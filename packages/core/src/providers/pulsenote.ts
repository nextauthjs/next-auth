/**
 * <div style={{backgroundColor: "#24292f", display: "flex", justifyContent: "space-between", color: "#fff", padding: 16}}>
 * <span>Built-in <b>Pulsenote</b> integration.</span>
 * <a href="https://pulsenote.eu">
 *  <img style={{display: "block"}} src="https://authjs.dev/img/providers/pulsenote.svg" width="48"/>
 * </a>
 * </div>
 *
 * @module providers/pulsenote
 */
import type { EmailConfig, EmailUserConfig } from "./index.js"
import { html, text } from "../lib/utils/email.js"

/**
 * Add Pulsenote login to your page.
 *
 * ### Setup
 *
 * #### Callback URL
 * ```
 * https://example.com/api/auth/callback/pulsenote
 * ```
 *
 * #### Configuration
 * ```ts
 * import { Auth } from "@auth/core"
 * import Pulsenote from "@auth/core/providers/pulsenote"
 *
 * const request = new Request(origin)
 * const response = await Auth(request, {
 *   providers: [Pulsenote({ apiKey: AUTH_PULSENOTE_KEY, from: AUTH_PULSENOTE_FROM })],
 * })
 * ```
 *
 * ### Resources
 *
 * - [Pulsenote documentation](https://pulsenote.eu/docs)
 * - [Pulsenote in Auth.js](https://pulsenote.eu/send-email/nextjs)
 *
 * ### Notes
 *
 * The Pulsenote provider is based on the [Email provider](https://authjs.dev/getting-started/authentication/email),
 * with its default HTML and text message. It sends one email per sign-in request
 * from a domain you have verified with Pulsenote.
 *
 * ## Help
 *
 * If you think you found a bug in the default configuration, you can [open an issue](https://authjs.dev/new/provider-issue).
 */
export default function Pulsenote(config: EmailUserConfig): EmailConfig {
  return {
    id: "pulsenote",
    type: "email",
    name: "Pulsenote",
    from: "Auth.js <no-reply@authjs.dev>",
    maxAge: 24 * 60 * 60,
    async sendVerificationRequest(params) {
      const { identifier: to, provider, url, theme } = params
      const apiKey = provider.apiKey
      if (!apiKey) throw new TypeError("Missing Pulsenote API key")
      const { host } = new URL(url)
      const res = await fetch(
        "https://api.pulsenote.eu/api/v1/notifications/send",
        {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: provider.from,
            to,
            subject: `Sign in to ${host}`,
            html: html({ url, host, theme }),
            text: text({ url, host }),
          }),
        }
      )

      const data = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error("Pulsenote error: " + JSON.stringify(data))

      // Pulsenote accepts the message but does not deliver it until the sending
      // domain is verified, returning the status "SANDBOX" instead of a silent
      // success. Surface it here, or the user waits for a link that never
      // arrives with nothing in the logs to explain why.
      if (data?.status === "SANDBOX")
        throw new Error(
          "Pulsenote: the sign-in email was accepted but not delivered, because the sending domain is not verified yet. Verify your domain in the Pulsenote dashboard."
        )
    },
    options: config,
  }
}
