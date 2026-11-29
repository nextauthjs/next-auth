import { getBody } from "../src/next/utils"

function post(body: string | null, contentType: string) {
  return new Request("http://localhost/api/auth/signin", {
    method: "POST",
    headers: { "content-type": contentType },
    body,
  })
}

describe("getBody", () => {
  it("parses a JSON body", async () => {
    const req = post('{"csrfToken":"token"}', "application/json")
    expect(await getBody(req)).toEqual({ csrfToken: "token" })
  })

  it("parses a form body", async () => {
    const req = post("csrfToken=token", "application/x-www-form-urlencoded")
    expect(await getBody(req)).toEqual({ csrfToken: "token" })
  })

  it("treats an empty JSON body as absent", async () => {
    const req = post("", "application/json")
    expect(await getBody(req)).toBeUndefined()
  })

  it("treats a malformed JSON body as absent", async () => {
    const req = post("{", "application/json")
    expect(await getBody(req)).toBeUndefined()
  })
})
