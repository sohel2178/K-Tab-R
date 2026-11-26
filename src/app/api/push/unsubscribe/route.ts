import { changeTopic } from "@/lib/pushTopic";

/** Leave the vehicle's topic — called on sign-out, like the Android app. */
export async function POST(req: Request) {
  return changeTopic(req, "unsubscribe");
}
