import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import { handleWhatsAppWebhook } from "../../src/controllers/webhookController.js";
import * as queueModule from "../../src/queues/messageQueue.js";

vi.mock("../../src/queues/messageQueue.js", () => ({
  isDuplicateMessage: vi.fn(),
  enqueueDebouncedMessage: vi.fn(),
}));

function invokeHandler(body) {
  return new Promise((resolve) => {
    const req = { body, query: {} };
    const res = {
      statusCode: 200,
      payload: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.payload = data;
        resolve({ statusCode: this.statusCode, body: this.payload });
        return this;
      },
    };
    handleWhatsAppWebhook(req, res, (err) => {
      resolve({ statusCode: 500, body: { error: err.message } });
    });
  });
}

describe("handleWhatsAppWebhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejeita payload inválido com status 400", async () => {
    const response = await invokeHandler({ from: "123", text: "" });
    expect(response.statusCode).toBe(400);
    expect(response.body.error).toBe("Payload inválido");
  });

  it("identifica mensagem duplicada e não reenfileira", async () => {
    queueModule.isDuplicateMessage.mockResolvedValue(true);

    const response = await invokeHandler({
      messageId: "wamid_dup_1",
      from: "5524999990000",
      text: "Oi",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body.duplicate).toBe(true);
    expect(queueModule.enqueueDebouncedMessage).not.toHaveBeenCalled();
  });

  it("enfileira mensagem nova válida", async () => {
    queueModule.isDuplicateMessage.mockResolvedValue(false);
    queueModule.enqueueDebouncedMessage.mockResolvedValue({ queued: true });

    const response = await invokeHandler({
      messageId: "wamid_new_1",
      from: "5524999990000",
      text: "Qual o status do pedido 1001?",
    });

    expect(response.statusCode).toBe(200);
    expect(response.body.received).toBe(true);
    expect(response.body.queued).toBe(true);
  });
});