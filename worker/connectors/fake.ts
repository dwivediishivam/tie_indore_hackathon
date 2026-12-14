import type { Job } from "../../src/lib/jobs-types.ts";
import type { JobIO } from "../index.ts";
import { checkInput } from "../prompt.ts";

/** What a fake import finds: one book, like the real demo account. */
export const FAKE_ITEMS = [{ sku: "DEMO-SKU-1", title: "Demo book", price: 499, quantity: 482 }];

/** Reports steps and a result without a browser; FAKE_ASK=1 makes it ask the owner once before finishing. */
export async function run(job: Job, io: JobIO): Promise<void> {
  const { expected } = checkInput(job);
  await io.send({ type: "step", text: "Opening Seller Central (fake)" });
  await io.send({ type: "step", text: job.kind === "import" ? "Reading Manage products" : `Working on ${job.kind.replace("_", " ")}` });
  if (process.env.FAKE_ASK) {
    const answer = await io.ask("Amazon wants a sign-in on the shop's computer. Reply when it is done.");
    await io.send({ type: "step", text: `Owner replied: ${answer}` });
  }
  if (job.kind === "import") return io.send({ type: "done", text: `Found ${FAKE_ITEMS.length} listing`, data: { items: FAKE_ITEMS } });

  const value = expected ?? `FAKE-${job.id.slice(0, 8).toUpperCase()}`;
  await io.send({ type: "step", text: "Saved and read the value back" });
  if (job.kind === "add_product" && job.productId) await io.send({ type: "linked", data: { productId: job.productId, externalId: value } });
  await io.send({ type: "done", data: { value } });
}
