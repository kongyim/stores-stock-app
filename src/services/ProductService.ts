import { apiRequest } from "@/lib/api";

export interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
  image_urls: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateProductData {
  name: string;
  price: number;
  quantity?: number;
  image_urls?: string[];
}

export type UpdateProductData = Partial<CreateProductData> & {
  is_active?: boolean;
};

export interface ProductFilters {
  id?: number;
  name?: string;
  // A number is an inclusive lower bound; a tuple is an inclusive [min, max] range.
  price?: number | [number, number];
  // The API requires whole integers for quantity bounds.
  quantity?: number | [number, number];
  // YYYY-MM-DD or ISO datetime; two comma-separated values form a range.
  created_at?: string;
  updated_at?: string;
  is_active?: "true" | "false" | "both";
}

export default class ProductService {
  static endpoint = "/products";

  static async getAll(filters: ProductFilters = {}): Promise<Product[]> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined) {
        params.set(key, Array.isArray(value) ? value.join(",") : String(value));
      }
    }
    const query = params.toString();

    return apiRequest<Product[]>(`${this.endpoint}${query ? `?${query}` : ""}`);
  }

  static async getById(id: number): Promise<Product | null> {
    const products = await this.getAll({
      id,
      is_active: "both",
    });

    return products[0] ?? null;
  }

  static async search(name: string) {
    return this.getAll({
      name,
      is_active: "true",
    });
  }

  static async create(data: CreateProductData): Promise<Product[]> {
    return apiRequest<Product[]>(this.endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  static async update(id: number, data: UpdateProductData): Promise<Product[]> {
    return apiRequest<Product[]>(this.endpoint, {
      method: "PATCH",
      body: JSON.stringify({ ...data, id }),
    });
  }

  static async updateQuantity(id: number, quantity: number) {
    return this.update(id, { quantity });
  }

  static async softDelete(id: number) {
    return apiRequest<Product[]>(this.endpoint, {
      method: "DELETE",
      body: JSON.stringify([id]),
    });
  }

  static async reactivate(id: number) {
    return this.update(id, {
      is_active: true,
    });
  }
}
