import { changeTopic } from "@/lib/pushTopic";

/**
 * Subscribe this browser's FCM token to the signed-in vehicle's topic
 * (topic = device id, exactly like the Android app's subscribeToTopic on login).
 */
export async function POST(req: Request) {
  return changeTopic(req, "subscribe");
}
