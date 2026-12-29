# The app for a real phone

One screen that asks for a story and shows it while it grows, and a second one to leave the first. The model is played by [a small server](../server/src/server.ts) on your computer, so it needs no key and costs nothing.

It ran on an iPhone 12 Pro and on a Galaxy A14, and [this is what was seen](../../docs/verification.md#two-phones).

```sh
pnpm install
pnpm build
pnpm --filter example-server start
```

The server listens on port 3334 of your computer, for the whole network that it is in. The phone has to be in the same one. The address of the computer goes into the app when it is built:

```sh
export EXPO_PUBLIC_MUSE=http://192.168.1.99:3334
pnpm --filter example-expo ios
pnpm --filter example-expo android
```

Expo makes the `ios/` and `android/` projects by itself, and Git ignores them.

| Prompt   | What the played model does                                                     |
| -------- | ------------------------------------------------------------------------------ |
| `story`  | Writes 100 words in 20 seconds. That is 476 characters                         |
| `broken` | Writes for 5 seconds, and then it is not there any more                        |
| `silent` | Never says a word. Muse gives up after 30 seconds                              |
| `kept`   | Has been asked before, so the answer comes from the store at once and is whole |

## What only a phone shows

Whatever the bold line on the screen says is also in the log of the phone, and so is every tap, and every time that the app goes to the background and comes back. Each of these lines begins with `LAB`. The server writes down each question with a number, the time and the system that asked.

Do each of these with `story`, on an iPhone and on an Android phone.

1. **It grows.** Tap `Ask`.
   - Screen: `Writing` with a number that goes up about five times a second, for 20 seconds, and then `Done, 476 characters`. When it stays at 0 and jumps to the end, the `fetch` does not stream.
   - Server: `the model begins`, a line for every 5 words, `done, after 20.2 s` or so.
2. **Stop.** Tap `Stop` after about 5 seconds.
   - Screen: `Stopped` at once, and it stays that.
   - Server: `stopped, the line to the phone is closed` within a second, and then after how many words the model has stopped. No more words after that.
3. **Ask again while it writes.** Tap `Ask` a second time after about 5 seconds.
   - Screen: the number goes back to 0 and grows again. It never jumps between two stories, and it ends with 476.
   - Server: the first number is `stopped`, and only the second one goes on to `done`.
4. **Leave.** Tap `Leave` after about 5 seconds, and `Back` a little later.
   - Screen: `Nobody has asked yet`. In the log of the phone no `Writing` comes after the tap.
   - Server: `stopped` within a second after the tap on `Leave`.
5. **The background.** Go to the home screen after about 5 seconds, and come back after 5 seconds. Then do it once more and come back after 40, when the model is done.
   - Screen: one of two things, soon after you are back. The rest comes and it ends with `Done, 476 characters`, or the phone has closed the line and it is `Nobody answers, again in 3s`.
   - Server: `done` when the line stayed open, and `stopped` when the phone has closed it.
   - Wrong: `Done` with fewer characters, or `Writing` with a number that does not change any more, long after the server has said `done`.
6. **The app is ended.** Swipe it away while it writes, and open it again.
   - Screen: `Nobody has asked yet`.
   - Server: `stopped`, soon after the swipe.
7. **No network.** Switch the Wi-Fi off after about 5 seconds, without mobile data, and on again after 10.
   - Screen: `Nobody answers, again in 3s`, and it stays that when the network is back. `Ask` works again then.
   - Server: `stopped`, or it hears nothing of it. Then the model writes to its end, and the log says `done` for a story that nobody got.
   - Wrong: `Writing` that never ends.
8. **The server is ended.** Press Ctrl-C on the computer while it writes. Tap `Ask` once more, start the server again, and tap `Ask` again.
   - Screen: `Nobody answers, again in 3s` at once, the same after the second tap, and a new story after the third.
   - Server: the log ends in the middle.

9. **The server hangs.** Freeze it while it writes, and let it go on after a minute:

   ```sh
   kill -STOP $(lsof -ti tcp:3334 -s tcp:listen)
   kill -CONT $(lsof -ti tcp:3334 -s tcp:listen)
   ```

   - Screen: the number stays as it is, and 45 seconds later it is `Nobody answers, again in 3s`. `Ask` works when the server is back.
   - Server: nothing while it is frozen. Then the question ends at once with `the model was too slow`, because its 30 seconds are over.
   - Wrong: `Writing` for longer than a minute.

## What Muse promises for 5, 7 and 9

**When a line breaks, the answer is `unavailable`** with a time to come again. The client never throws, and never says `done` for an answer that is not whole. That is in [the documentation](../../docs/web.md#the-client), and it counts for every line that breaks, also in the background and without a network. A line that dies and stays open breaks 45 seconds after the last sign of life. A phone may stop that clock while the app is in the background.

Everything else is up to the phone, and Muse promises nothing there:

- **The background.** Muse does not know that the app is there. It neither stops the model nor holds the line. How long the app may still read, and whether the line survives, is what the phone decides.
- **The rest of an answer.** Nothing goes on where it broke. Whoever asks again gets a new answer, and pays for it.
- **The model.** The server stops it when it hears that the line is closed. A phone that loses its network may not say that, and then the answer is written to its end and paid.
