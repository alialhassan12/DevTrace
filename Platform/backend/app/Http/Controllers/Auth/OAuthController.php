<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Exception;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class OAuthController extends Controller
{
    public function redirect(string $provider)
    {
        abort_unless(in_array($provider, ["google", "github"]), 404);

        /** @var AbstractProvider $driver */
        $driver = Socialite::driver($provider);
        $redirect = $driver->stateless()->redirect()->getTargetUrl();

        return response()->json([
            "url" => $redirect,
        ]);
    }

    public function callback(string $provider)
    {
        abort_unless(in_array($provider, ["google", "github"]), 404);

        try {
            /** @var AbstractProvider $driver */
            $driver = Socialite::driver($provider);
            $providerUser = $driver->stateless()->user();

            // get and verify provider email
            $email = $providerUser->getEmail();
            $emailVerified = false;

            if ($provider === "google") {
                $emailVerified = ($providerUser->user["email_verified"] ?? false) === true;
            }

            if ($provider === "github") {
                // Requires the user:email OAuth scope.
                $response = Http::withToken($providerUser->token)
                    ->acceptJson()
                    ->get("https://api.github.com/user/emails");

                if ($response->successful()) {
                    $verifiedEmail = $response->json();

                    $emailVerified = collect($verifiedEmail)->contains(
                        fn($item) => $item["email"] === $email && $item["verified"] === true,
                    );
                }
            }

            if (!$email || !$emailVerified) {
                return redirect(
                    rtrim(config("app.frontend_url"), "/") .
                        "/auth/login?oauth_error=email_not_verified",
                );
            }

            // Find or create the user and link the provider atomically
            $user = DB::transaction(function () use ($provider, $providerUser, $email) {
                // Find user using the provider identity
                $user = User::whereHas("providers", function ($query) use (
                    $provider,
                    $providerUser,
                ) {
                    $query
                        ->where("provider", $provider)
                        ->where("provider_user_id", (string) $providerUser->getId());
                })->first();

                // Find user using verified email
                if (!$user) {
                    $user = User::where("email", $email)->lockForUpdate()->first();
                }

                if (!$user) {
                    $user = User::create([
                        "name" =>
                            $providerUser->getName() ??
                            ($providerUser->getNickname() ?? Str::before($email, "@")),

                        "email" => $email,

                        "password" => Hash::make(Str::random(64)),
                    ]);
                } else {
                    if (!$user->name && $providerUser->getName()) {
                        $user->update([
                            "name" => $providerUser->getName(),
                        ]);
                    }
                }

                // Check whether this provider is already linked
                $linkedProvider = $user->providers()->where("provider", $provider)->first();

                if ($linkedProvider) {
                    // check if it linked to diff acc
                    if (
                        (string) $linkedProvider->provider_user_id !==
                        (string) $providerUser->getId()
                    ) {
                        throw new \RuntimeException(
                            "A different account from this provider is already linked.",
                        );
                    }
                } else {
                    // link the provider
                    $user->providers()->create([
                        "provider" => $provider,
                        "provider_user_id" => (string) $providerUser->getId(),
                    ]);
                }

                return $user;
            });

            $token = $user->createToken("auth-token")->plainTextToken;

            return redirect(
                rtrim(config("app.frontend_url"), "/") .
                    "/oauth/callback?token=" .
                    urlencode($token),
            );
        } catch (Exception $exception) {
            Log::error("OAuth authentication failed", [
                "provider" => $provider,
                "error" => $exception->getMessage(),
            ]);

            $error = str_contains($exception->getMessage(), "already linked")
                ? "account_conflict"
                : "authentication_failed";

            return redirect(
                rtrim(config("app.frontend_url"), "/") . "/login?oauth_error=" . $error,
            );
        }
    }
}
