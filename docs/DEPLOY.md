# Put the backend online and connect the frontend

No coding needed. Takes about 15 minutes. You'll end up with a web address for the backend, like `https://quackback-backend.onrender.com`, and the Lovable app will talk to it.

## 1. Get an OpenAI API key (5 min)

1. Go to https://platform.openai.com and log in.
2. Make sure your account has credits under **Billing**.
3. Open https://platform.openai.com/api-keys, click **Create new secret key**, name it `quackback`, and copy it. It starts with `sk-`.
4. Keep it somewhere private. Don't paste it in the repo, in Lovable, or in a group chat.

You can skip this step for now. The backend then runs in demo mode with sample replies.

## 2. Put the backend on Render (5 min)

1. Go to https://render.com and click **Get Started**. Sign up with **GitHub** (the account that owns the repo).
2. Open this link: https://render.com/deploy?repo=https://github.com/zaina1405/Hackathon-project-terminalhacks26
3. Render reads `render.yaml` from the repo and shows one service called **quackback-backend**.
4. It asks for **OPENAI_API_KEY**. Paste the key from step 1 (or leave it empty for demo mode).
5. Click **Apply** (or **Deploy Blueprint**). Wait for it to say **Live**. The first build takes 2 to 4 minutes.
6. Click the service and copy its web address at the top, for example `https://quackback-backend.onrender.com`.
7. Check it works: open that address with `/health` on the end. You should see `{"ok":true,...}`. If it says `"mock_llm":true`, the key wasn't picked up (see the "Changing the key later" section below).

## 3. Point the Lovable app at it (2 min)

Open your project in Lovable and send this message in the chat, with your real address:

> In src/lib/api.ts, use https://quackback-backend.onrender.com as the backend URL when VITE_API_URL isn't set. Don't change anything else.

Then open the preview, start a session, and check that the "Demo mode: sample replies" note is gone.

## 4. Voice

Nothing to set up. Voice runs in the browser: the mic button uses the browser's built-in speech recognition (Chrome, Edge and Safari), and Sam's replies are read out with the device's own voices. It costs nothing. In browsers without speech recognition, such as Firefox, people type instead.

## Good to know

- **The free plan sleeps.** After 15 minutes with no visitors, the backend naps, and the next request takes about a minute to wake it. Before a demo, open the `/health` address once to wake it up.
- **Sessions reset** when the backend restarts or redeploys, because they're kept in memory for now.
- **Changing the key later:** in Render, open the service, go to **Environment**, edit `OPENAI_API_KEY`, and save. It restarts by itself.
- **Changing the model:** the backend uses `gpt-6-luna`. To use another OpenAI model, edit `AI_MODEL` the same way.
- **Updates deploy themselves.** Every merge to `main` on GitHub redeploys the backend.
