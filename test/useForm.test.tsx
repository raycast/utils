// @vitest-environment jsdom

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FormValidation, useForm } from "../src/useForm";

describe("useForm", () => {
  afterEach(cleanup);

  async function submitRequiredDate(date: Date | null) {
    const onSubmit = vi.fn();
    const { result } = renderHook(() =>
      useForm<{ date: Date | null }>({ onSubmit, validation: { date: FormValidation.Required } }),
    );
    await act(async () => {
      await result.current.handleSubmit({ date });
    });
    return { onSubmit, error: result.current.itemProps.date.error };
  }

  it.each(["1969-07-20T00:00:00.000Z", "1970-01-01T00:00:00.000Z", "2024-01-01T00:00:00.000Z"])(
    "accepts %s as a required date",
    async (iso) => {
      const date = new Date(iso);
      const { onSubmit, error } = await submitRequiredDate(date);

      expect(error).toBeUndefined();
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ date });
    },
  );

  it.each([
    ["a missing date", null],
    ["an invalid date", new Date(NaN)],
  ])("rejects %s when the date is required", async (_, date) => {
    const { onSubmit, error } = await submitRequiredDate(date);

    expect(error).toBe("The item is required");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
