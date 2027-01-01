import { afterEach, expect, it, vi } from "vitest"
import AnyOAuth from "../../src/providers/anyoauth"

afterEach(() => {
  vi.unstubAllGlobals()
})

it("AnyOAuth should expose the expected OAuth 2 configuration", () => {
  const config = AnyOAuth({
    clientId: "anyoauth-client-id",
    clientSecret: "anyoauth-client-secret",
  })
  expect(config.id).toBe("anyoauth")
  expect(config.name).toBe("AnyOAuth")
  expect(config.type).toBe("oauth")
  expect(config.checks).toEqual(["pkce", "state"])
  expect(config.authorization).toEqual({
    url: "https://api.anyoauth.com/authorize",
    params: {
      provider: "google",
      scope: "profile",
    },
  })
  expect(config.token).toBe("https://api.anyoauth.com/v1/token")
  expect(config.userinfo?.url).toBe("https://api.anyoauth.com/v1/profile")
  expect(config.style).toEqual({ brandColor: "#6363F1" })
})

it("AnyOAuth should default to google when called without config", () => {
  const config = AnyOAuth()
  expect(config.id).toBe("anyoauth")
  expect(config.authorization).toEqual({
    url: "https://api.anyoauth.com/authorize",
    params: {
      provider: "google",
      scope: "profile",
    },
  })
})

it("AnyOAuth should let the upstream provider be overridden", () => {
  const github = AnyOAuth({ provider: "github" })
  expect(github.authorization).toEqual({
    url: "https://api.anyoauth.com/authorize",
    params: {
      provider: "github",
      scope: "profile",
    },
  })
  const email = AnyOAuth({ provider: "email" })
  expect(email.authorization).toEqual({
    url: "https://api.anyoauth.com/authorize",
    params: {
      provider: "email",
      scope: "profile",
    },
  })
})

it("AnyOAuth should map the profile fields to the Auth.js user", () => {
  const config = AnyOAuth()
  const profile = config.profile!(
    {
      subject: "proj_usr_123",
      provider: "google",
      providerSubject: "google-456",
      name: "Ada Lovelace",
      username: "ada",
      email: "ada@example.com",
      emailVerified: true,
      avatarUrl: "https://example.com/ada.png",
    },
    {
      access_token: "aop_token",
      token_type: "Bearer",
      expires_in: 900,
      scope: "profile",
    }
  )
  expect(profile).toEqual({
    id: "proj_usr_123",
    name: "Ada Lovelace",
    email: "ada@example.com",
    image: "https://example.com/ada.png",
  })
})

it("AnyOAuth should fall back to username and omit missing optional fields", () => {
  const config = AnyOAuth()
  const profile = config.profile!(
    {
      subject: "proj_usr_789",
      provider: "github",
      providerSubject: "gh-789",
      name: null,
      username: "octocat",
      email: null,
      emailVerified: false,
      avatarUrl: null,
    },
    {
      access_token: "aop_token",
      token_type: "Bearer",
      expires_in: 900,
      scope: "profile",
    }
  )
  expect(profile).toEqual({
    id: "proj_usr_789",
    name: "octocat",
    email: undefined,
    image: undefined,
  })
})

it("AnyOAuth should request the profile with the bearer access token", async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        subject: "proj_usr_123",
        provider: "google",
        providerSubject: "google-456",
        name: "Ada Lovelace",
        username: "ada",
        email: "ada@example.com",
        emailVerified: true,
        avatarUrl: "https://example.com/ada.png",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )
  )
  vi.stubGlobal("fetch", fetchMock)

  const config = AnyOAuth()
  const userinfo = config.userinfo!
  const profile = await userinfo.request!({
    tokens: {
      access_token: "aop_token",
      token_type: "Bearer",
      expires_in: 900,
      scope: "profile",
    },
    provider: {
      ...config,
      signinUrl: "https://example.com/api/auth/signin/anyoauth",
      callbackUrl: "https://example.com/api/auth/callback/anyoauth",
    } as any,
  })

  expect(fetchMock).toHaveBeenCalledWith(
    "https://api.anyoauth.com/v1/profile",
    {
      headers: { Authorization: "Bearer aop_token" },
    }
  )
  expect(profile).toMatchObject({
    subject: "proj_usr_123",
    email: "ada@example.com",
  })
})

it("AnyOAuth should surface profile request failures", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("nope", { status: 401 }))
  )
  const config = AnyOAuth()
  const userinfo = config.userinfo!
  await expect(
    userinfo.request!({
      tokens: { access_token: "aop_bad", token_type: "Bearer" },
      provider: {
        ...config,
        signinUrl: "https://example.com/api/auth/signin/anyoauth",
        callbackUrl: "https://example.com/api/auth/callback/anyoauth",
      } as any,
    })
  ).rejects.toThrow("status 401")
})
