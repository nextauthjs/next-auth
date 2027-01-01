/**
 * <div class="provider" style={{backgroundColor: "#6363F1", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#fff", padding: 16}}>
 * <span>Built-in <b>AnyOAuth</b> integration.</span>
 * <a href="https://anyoauth.com">
 *   <img style={{display: "block"}} src="https://authjs.dev/img/providers/anyoauth.svg" height="48" width="48"/>
 * </a>
 * </div>
 *
 * @module providers/anyoauth
 */
import type { OAuth2Config, OAuthUserConfig } from "./index.js"

/** The provider AnyOAuth should use for the sign-in. */
export type AnyOAuthProvider = "google" | "github" | "email"

/** The returned user profile from AnyOAuth when using the profile callback. */
export interface AnyOAuthProfile extends Record<string, any> {
  /** Stable identifier for the user within the AnyOAuth project */
  subject: string
  /** The upstream provider that authenticated the user */
  provider: AnyOAuthProvider
  /** The user's identifier at the upstream provider */
  providerSubject: string
  /** The user's display name */
  name: string | null
  /** The user's username at the upstream provider */
  username: string | null
  /** The user's email address */
  email: string | null
  /** Whether the upstream provider has verified the user's email address */
  emailVerified: boolean
  /** The URL of the user's avatar */
  avatarUrl: string | null
}

/**
 * Add AnyOAuth login to your page.
 *
 * AnyOAuth is a multi-provider sign-in layer: your app talks to AnyOAuth and
 * AnyOAuth handles Google, GitHub or email sign-in for the project, returning a
 * single normalized profile.
 *
 * ### Setup
 *
 * #### Callback URL
 * ```
 * https://example.com/api/auth/callback/anyoauth
 * ```
 *
 * Register the callback URL in your AnyOAuth project's allowed redirect URIs.
 *
 * #### Configuration
 *```ts
 * import { Auth } from "@auth/core"
 * import AnyOAuth from "@auth/core/providers/anyoauth"
 *
 * const request = new Request(origin)
 * const response = await Auth(request, {
 *   providers: [
 *     AnyOAuth({
 *       clientId: ANYOAUTH_CLIENT_ID,
 *       clientSecret: ANYOAUTH_CLIENT_SECRET,
 *     }),
 *   ],
 * })
 * ```
 *
 * You can choose the upstream provider with the `provider` option (defaults to
 * `"google"`):
 *
 * ```ts
 * AnyOAuth({
 *   clientId: ANYOAUTH_CLIENT_ID,
 *   clientSecret: ANYOAUTH_CLIENT_SECRET,
 *   provider: "github",
 * })
 * ```
 *
 * ### Resources
 *
 * - [AnyOAuth documentation](https://anyoauth.com/docs/)
 * - [AnyOAuth integrations](https://anyoauth.com/integrations/)
 *
 * ### Notes
 *
 * By default, Auth.js assumes that the AnyOAuth provider is
 * based on the [OAuth 2](https://www.rfc-editor.org/rfc/rfc6749.html) specification.
 *
 * AnyOAuth requires PKCE (S256), so the provider enables both the `pkce` and
 * `state` checks.
 *
 * :::tip
 *
 * The AnyOAuth provider comes with a [default configuration](https://github.com/nextauthjs/next-auth/blob/main/packages/core/src/providers/anyoauth.ts).
 * To override the defaults for your use case, check out [customizing a built-in OAuth provider](https://authjs.dev/guides/configuring-oauth-providers).
 *
 * :::
 *
 * :::info **Disclaimer**
 *
 * If you think you found a bug in the default configuration, you can [open an issue](https://authjs.dev/new/provider-issue).
 *
 * Auth.js strictly adheres to the specification and it cannot take responsibility for any deviation from
 * the spec by the provider. You can open an issue, but if the problem is non-compliance with the spec,
 * we might not pursue a resolution. You can ask for more help in [Discussions](https://authjs.dev/new/github-discussions).
 *
 * :::
 */
export default function AnyOAuth(
  config: OAuthUserConfig<AnyOAuthProfile> & {
    /**
     * The upstream provider AnyOAuth should use for sign-in.
     *
     * @default "google"
     */
    provider?: AnyOAuthProvider
  } = {}
): OAuth2Config<AnyOAuthProfile> {
  return {
    id: "anyoauth",
    name: "AnyOAuth",
    type: "oauth",
    checks: ["pkce", "state"],
    authorization: {
      url: "https://api.anyoauth.com/authorize",
      params: {
        provider: config.provider ?? "google",
        // Request only the profile scope so Auth.js does not add its default
        // `openid profile email` scope and trigger AnyOAuth's OIDC flow.
        scope: "profile",
      },
    },
    token: "https://api.anyoauth.com/v1/token",
    userinfo: {
      url: "https://api.anyoauth.com/v1/profile",
      async request({ tokens, provider }) {
        const res = await fetch(provider.userinfo?.url as URL, {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        })
        if (!res.ok) {
          throw new Error(
            `AnyOAuth profile request failed with status ${res.status}`
          )
        }
        return await res.json()
      },
    },
    profile(profile) {
      return {
        id: profile.subject,
        name: profile.name ?? profile.username ?? undefined,
        email: profile.email ?? undefined,
        image: profile.avatarUrl ?? undefined,
      }
    },
    style: { brandColor: "#6363F1" },
    options: config,
  }
}
