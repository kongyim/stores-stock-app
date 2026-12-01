import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveProduct, changeProductStatus } from "@/app/products/actions";
import ProductService, { type Product } from "@/services/ProductService";

vi.mock("@/services/ProductService", () => ({
  default: {
    create: vi.fn(),
    update: vi.fn(),
    softDelete: vi.fn(),
    reactivate: vi.fn(),
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
const service = vi.mocked(ProductService);
const redirected = new Error("redirect control flow");
const product: Product = {
  id: 42,
  name: "Screw",
  price: 3.95,
  quantity: 0,
  image_urls: [],
  is_active: true,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

function form(fields: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    name: " Screw ",
    price: "3.95",
    quantity: "0",
    image_urls: "",
    ...fields,
  }))
    data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(redirect).mockImplementation(() => {
    throw redirected;
  });
});

describe("saveProduct", () => {
  it("validates creation form data, revalidates and redirects outside the error handler", async () => {
    service.create.mockResolvedValue([{ ...product }]);
    await expect(saveProduct(null, {}, form())).rejects.toBe(redirected);
    expect(service.create).toHaveBeenCalledExactlyOnceWith({
      name: "Screw",
      price: 3.95,
      quantity: 0,
      image_urls: [],
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/products/42");
    expect(redirect).toHaveBeenCalledWith("/products/42?saved=1");
  });
  it("updates using the bound ID and converts newline-separated image URLs", async () => {
    service.update.mockResolvedValue([{ ...product }]);
    await expect(
      saveProduct(
        42,
        {},
        form({
          id: "99",
          image_urls:
            "https://example.com/a.jpg\n\n https://example.com/b.jpg ",
        }),
      ),
    ).rejects.toBe(redirected);
    expect(service.update).toHaveBeenCalledExactlyOnceWith(42, {
      name: "Screw",
      price: 3.95,
      quantity: 0,
      image_urls: ["https://example.com/a.jpg", "https://example.com/b.jpg"],
    });
    expect(service.create).not.toHaveBeenCalled();
  });
  it("allows omitted optional quantity", async () => {
    service.create.mockResolvedValue([{ ...product }]);
    await expect(saveProduct(null, {}, form({ quantity: "" }))).rejects.toBe(
      redirected,
    );
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: undefined }),
    );
  });
  it.each<Record<string, string>>([
    { name: " " },
    { price: "" },
    { price: "3oops" },
    { price: "-1" },
    { quantity: "0.5" },
    { image_urls: "javascript:alert(1)" },
  ])("rejects invalid form fields %j without mutation", async (fields) => {
    const result = await saveProduct(null, {}, form(fields));
    expect(result.message).toBe("Check the highlighted fields.");
    expect(result.errors).toBeDefined();
    expect(service.create).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
  it("rejects an invalid bound ID", async () => {
    expect(await saveProduct(0, {}, form())).toEqual({
      message: "Invalid product ID.",
    });
    expect(service.update).not.toHaveBeenCalled();
  });
  it.each([{ response: [] }, { response: [{ ...product, id: 99 }] }])(
    "does not claim success for an unconfirmed update %j",
    async ({ response }) => {
      service.update.mockResolvedValue(response);
      const result = await saveProduct(42, {}, form());
      expect(result.message).toContain("could not be confirmed");
      expect(redirect).not.toHaveBeenCalled();
    },
  );
  it("sanitizes save failures and does not retry creation", async () => {
    service.create.mockRejectedValue(new Error("secret credentials"));
    expect(await saveProduct(null, {}, form())).toEqual({
      message:
        "The save could not be confirmed. Check the product list before trying again.",
    });
    expect(service.create).toHaveBeenCalledTimes(1);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("changeProductStatus", () => {
  it("requires explicit confirmation before deactivation", async () => {
    const result = await changeProductStatus(42, false, {}, new FormData());
    expect(result.message).toContain("Confirm");
    expect(service.softDelete).not.toHaveBeenCalled();
  });
  it("soft deletes a confirmed selection", async () => {
    service.softDelete.mockResolvedValue([{ ...product, is_active: false }]);
    const data = new FormData();
    data.set("confirm", "yes");
    await expect(changeProductStatus(42, false, {}, data)).rejects.toBe(
      redirected,
    );
    expect(service.softDelete).toHaveBeenCalledExactlyOnceWith(42);
    expect(redirect).toHaveBeenCalledWith("/?status=false");
  });
  it("reactivates an inactive product", async () => {
    service.reactivate.mockResolvedValue([{ ...product }]);
    await expect(
      changeProductStatus(42, true, {}, new FormData()),
    ).rejects.toBe(redirected);
    expect(service.reactivate).toHaveBeenCalledExactlyOnceWith(42);
    expect(redirect).toHaveBeenCalledWith("/products/42?saved=1");
  });
  it("rejects invalid IDs without mutations", async () => {
    expect(await changeProductStatus(-1, true, {}, new FormData())).toEqual({
      message: "Invalid product selection.",
    });
    expect(service.reactivate).not.toHaveBeenCalled();
  });
  it("requires a confirmed status in the service response", async () => {
    service.reactivate.mockResolvedValue([{ ...product, is_active: false }]);
    const result = await changeProductStatus(42, true, {}, new FormData());
    expect(result.message).toContain("could not be confirmed");
    expect(redirect).not.toHaveBeenCalled();
  });
  it("sanitizes status errors without retrying", async () => {
    service.reactivate.mockRejectedValue(new Error("secret"));
    expect(await changeProductStatus(42, true, {}, new FormData())).toEqual({
      message:
        "The change could not be confirmed. Refresh to check the current status.",
    });
    expect(service.reactivate).toHaveBeenCalledTimes(1);
  });
});
