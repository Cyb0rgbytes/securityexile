import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { APP_ORIGIN } from "@/lib/site/hosts";
import { letter, sendEmail } from "./send";

/** Welcomes a member who has just claimed a handle. Sent after the response; a failure changes nothing for them. */
export async function sendWelcome(memberId: string, handle: string): Promise<void> {
  const to = (await currentUser())?.primaryEmailAddress?.emailAddress;
  if (!to) return;
  const { env, ctx } = getCloudflareContext();
  ctx.waitUntil(
    sendEmail(env, {
      to,
      subject: `Welcome to Security Exile, ${handle}`,
      ...letter({
        lang: "en",
        title: `Welcome, ${handle}`,
        paragraphs: [
          "Your profile is ready. Security Exile is where members publish writeups, track their skills and form teams for practice events.",
          "A good first step: read a recent writeup, then post one of your own.",
        ],
        button: { label: "Read the writeups", url: `${APP_ORIGIN}/writeups` },
        note: "You're getting this once because you created an account at securityexile.com.",
      }),
      idempotencyKey: `welcome/${memberId}`,
    }),
  );
}
