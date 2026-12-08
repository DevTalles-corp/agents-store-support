import { z } from "zod";
import { filterProducts, findProduct } from "../data/store.js";
import { tool } from "@openai/agents";
import { searchProductsParams } from "../shared/schemas.js";

export const searchProductsTool = tool({
  name: "search_products",
  description:
    "Busca productos del catálogo por texto, categoría y precio máximo.",
  parameters: searchProductsParams,
  execute: async (filter) => {
    const products = await filterProducts(filter);
    if (products.length === 0)
      return `No hay productos que coincidan con la búsqueda.`;
    return products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      stock: product.stock,
    }));
  },
});

export const getProductTool = tool({
  name: "get_product",
  description: `Devuelve la ficha completa de un producto
     por su ID, incluida la descripción y el stock. `,
  parameters: z.object({
    id: z.string().describe('ID del producto, por ejemplo: "P-101"'),
  }),
  execute: async ({ id }) => {
    const product = await findProduct(id);
    return product ?? `No existe un producto con id ${id} `;
  },
});
