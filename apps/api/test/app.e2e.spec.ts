import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { AppModule } from "../src/app.module.js";

describe("API smoke", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /assets returns array", async () => {
    const res = await request(app.getHttpServer()).get("/assets");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("POST /ask returns explainable response", async () => {
    const res = await request(app.getHttpServer())
      .post("/ask")
      .send({ query: "AIOS 支持什么能力" });
    expect(res.status).toBe(201);
    expect(typeof res.body.answer).toBe("string");
    expect(Array.isArray(res.body.citations)).toBe(true);
    expect(res.body.retrieval).toBeDefined();
    expect(Array.isArray(res.body.retrieval.results)).toBe(true);
    expect(res.body.rerank).toBeDefined();
    expect(res.body.grounding).toBeDefined();
    expect(res.body.execution).toBeDefined();
  });
});
