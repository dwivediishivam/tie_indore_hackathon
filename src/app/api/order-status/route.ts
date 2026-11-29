import { z } from "zod";
import { ActionError } from "@/lib/actions";
import { body, handle, requireOwner } from "@/lib/server/http";
import { store } from "@/lib/server/store";
import { view } from "@/lib/server/view";

export async function POST(request: Request) {
  return handle(async () => {
    const id = await requireOwner();
    const input = await body(request, z.object({ orderId: z.string(), status: z.enum(["new", "accepted", "fulfilled", "cancelled"]).optional(), paid: z.boolean().optional() }));
    const ws = await store().mutate(id, (current) => {
      if (!current.orders.some((o) => o.id === input.orderId)) throw new ActionError("Order not found.");
      return { ...current, orders: current.orders.map((o) => (o.id === input.orderId ? { ...o, status: input.status ?? o.status, paid: input.paid ?? o.paid } : o)) };
    });
    return view(ws, new URL(request.url).origin);
  });
}
