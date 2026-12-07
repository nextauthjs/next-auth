import { afterEach, expect, it, vi } from "vitest"
import Pulsenote from "../../src/providers/pulsenote"

const theme = { brandColor: "#346df1", buttonText: "#fff" }
const params = {
  identifier: "user@example.com",
  url: "https://example.com/callback?token=abc",
  provider: { apiKey: "pk_test_123", from: "login@acme.com" },
  theme,
} as any

afterEach(() => {
  vi.restoreAllMocks()
})

it("has the expected email provider shape", () => {
  const config = Pulsenote({ apiKey: "pk_test_123" })
  expect(config.id).toBe("pulsenote")
  expect(config.type).toBe("email")
  expect(config.name).toBe("Pulsenote")
  expect(config.maxAge).toBe(24 * 60 * 60)
})

it("POSTs the magic link to the Pulsenote API", async () => {
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(
      new Response(JSON.stringify({ status: "QUEUED" }), { status: 200 })
    )

  const config = Pulsenote({ apiKey: "pk_test_123" })
  await config.sendVerificationRequest!(params)

  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
  expect(url).toBe("https://api.pulsenote.eu/api/v1/notifications/send")
  expect((init.headers as Record<string, string>)["x-api-key"]).toBe(
    "pk_test_123"
  )
  const body = JSON.parse(init.body as string)
  expect(body.to).toBe("user@example.com")
  expect(body.from).toBe("login@acme.com")
  expect(body.subject).toBe("Sign in to example.com")
  expect(body.html).toContain("example.com")
  expect(typeof body.text).toBe("string")
})

it("throws when the sending domain is not verified (SANDBOX)", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify({ status: "SANDBOX" }), { status: 200 })
  )
  const config = Pulsenote({ apiKey: "pk_test_123" })
  await expect(config.sendVerificationRequest!(params)).rejects.toThrow(
    /not delivered/i
  )
})

it("throws on an API error response", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify({ message: "bad key" }), { status: 401 })
  )
  const config = Pulsenote({ apiKey: "pk_test_123" })
  await expect(config.sendVerificationRequest!(params)).rejects.toThrow(
    /Pulsenote error/
  )
})

it("throws when the API key is missing", async () => {
  const config = Pulsenote({})
  await expect(
    config.sendVerificationRequest!({
      ...params,
      provider: { from: "login@acme.com" },
    })
  ).rejects.toThrow(/Missing Pulsenote API key/)
})
