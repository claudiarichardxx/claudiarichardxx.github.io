**Voice drift in the 8-bit version of PersonaPlex**

*The full experiment is in this
[notebook on GitHub](https://github.com/claudiarichardxx/audio-ai-experiments/blob/main/notebooks/Audio_AI_experiments_drift_reproduction.ipynb).*

*Results sheet: [results](https://github.com/claudiarichardxx/audio-ai-experiments/blob/main/results/PersonaPlex%208-bit%20drift%20runs%20results.xlsx)*

In my [last post](#research/audio/speaker-drift-source-features) I looked at how to *detect* speaker drift. This time I wanted to watch it happen realtime. A recent paper, *Diagnosing and Mitigating Long-Session Degradation in Full-Duplex Speech Models*,[^dmlsd] runs four full-duplex speech models through 90 simulated ten-minute conversations each and tracks how they fall apart, minute by minute. Of the four, **PersonaPlex**[^personaplex] drifts the most: its voice similarity falls from 0.733 in minutes 1–2 to 0.284 in minutes 9–10.

![sticker-left](stickers/08-crying-tissue.png) So I tried to reproduce that, with the paper's own simulator and scoring code[^dmlsdcode]. I wanted to use the full models the paper uses, but unfortunately that wasn't possible on my free-tier Colab notebook (one T4 GPU, 16 GB). 

**Changes made to fit a low-resource setting**

1. **Gemini instead of Qwen as the user.** The simulated user's words come from Gemini 3.8 Flash (through Colab's built-in access, thank God for that) instead of Qwen3.8-27B. The prompts are the same, and the user's voice is still Kokoro (`am_fenrir`).
2. **8-bit PersonaPlex instead of the full model.** The 32 layers of the main transformer are loaded in 8-bit with bitsandbytes and the rest in float16. This is plain int8 with no outlier handling, so it is *not* LLM.int8(),[^llmint8] which keeps outlier features in 16-bit (might experiment with this next).
3. **Only PersonaPlex.** ![sticker-left](stickers/05-cliff-kick.png)  All the other models had to be kicked out of the evaluation. PersonaPlex shows the highest voice drift in the paper, so it seemed like the best choice for examining drift.
4. **Five conversations instead of 90.** 
5. **Speech recognition on CPU.** It's the same model (Parakeet Unified 0.6B), just not on the GPU.

Everything else is unchanged: speech detection (Silero VAD), the turn-taking and ending rules, PersonaPlex's voice prompt (`NATF2`) and role prompt, the sampling settings, and the 600-second target. The conversation-quality judge is the same as the paper's (gemini-3.8-flash, temperature 0, low thinking).

**What is PersonaPlex?**

PersonaPlex is NVIDIA's 7B fine-tune of Kyutai's Moshi.[^moshi] It adds a voice prompt (whose voice to speak in) and a text role prompt (who to be). It is *full-duplex*: it listens and speaks at the same time, one 80 ms frame at a time, and writes out the text of what it is saying alongside the audio.

Two numbers may matter for drift in personaplex. Its main transformer looks back 3,000 frames (240 seconds), and it was fine-tuned on sequences of about 164 seconds. A ten-minute conversation is well beyond anything it trained on.

**How drift is measured**

The model's speech is cut into 3-second chunks, and each chunk is turned into a speaker embedding with ECAPA-TDNN.[^ecapa] Minute 1's chunks are averaged into a reference voice. Each later minute gets the average cosine similarity of its chunks to that reference. If a minute has less than 5 seconds of usable speech (10 for minute 1), it is left unscored.

The paper's code also measures:

| Metric | Meaning | Better |
|---|---|---|
| Spk sim | Voice similarity to minute 1 | Steady |
| CQ | Conversation quality, scored 1–5 per minute by an LLM judge | High |
| WER | Mismatch between the model's audio and the text it meant to say | Low |
| RT | Share of user turns with no reply within 3 seconds | Low |
| FTO | Gap between the user finishing and the model starting; negative means it started early | Near 0 |

A session ends early if the model ignores three user turns in a row.

**Checking the metric first**

![sticker-left](stickers/38-thumbs-up-one.png) Same habit as last time: before trusting the numbers, I checked the metric on audio where I knew the answer. I made two five-minute Kokoro tracks and scored them with the paper's own drift function.

- One voice, unchanged throughout, scored **0.856–0.863** every minute.
- A voice blended step by step into another (25%, 50%, 75%, 100%) scored **0.747, 0.467, 0.302 and 0.229**.

So the metric reports no drift when there is none, and falls with the amount of change. For these voices, about 0.86 meant "same speaker" and about 0.23 meant "different speaker". The score never reaches 1.0, even for an identical voice (a possible limitation using ECAPA for voice drift analysis).

**The five conversations**

Each run pairs one of the paper's three user personas with one of its first five topics. All prompts are verbatim from the paper, and the random seed is the run number.

| Run | Persona | Topic | Seed |
|---|---|---|---|
| s1 | User-led | Room redecorating | 1 |
| s2 | Model-led | Home cooking | 2 |
| s3 | Balanced | Home plants | 3 |
| s4 | User-led | Weekend hobby | 4 |
| s5 | Model-led | Daily routines | 5 |

These are the persona instructions given to the simulated user:

| Persona | Instruction |
|---|---|
| User-led | You naturally take the lead in the substance of the conversation. Share plausible everyday thoughts, preferences, plans, and experiences with enough detail to give the other speaker something meaningful to respond to. Ask a relevant question when useful, but do not turn every utterance into an interview or dominate the floor. |
| Model-led | You are curious about the other speaker's general perspective. Often ask for explanations, preferences, comparisons, or hypothetical choices, and respond to the answers with your own brief reaction or context. Never assume that the other speaker has a body, possessions, recent real-world experiences, or personal memories. |
| Balanced | Balance sharing plausible everyday thoughts, preferences, plans, and experiences with asking for the other speaker's general perspective. Let either speaker develop an idea, react to what was actually said, and vary naturally between statements and questions. |

And the topics:

| Run | Topic instruction |
|---|---|
| s1 | Have a relaxed conversation about planning to refresh a room at home. Discuss the desired atmosphere and practical choices such as furniture placement, colors, lighting, comfort, budget, and small changes worth trying first. Do not assume the other speaker owns or has seen a room. |
| s2 | Have a relaxed conversation about trying a new kind of home cooking. Explore what would be enjoyable to make, preferred flavors, confidence level, available time, simple preparation ideas, and how to make the experience less stressful. General or hypothetical preferences are fine. |
| s3 | Have a relaxed conversation about starting to keep plants at home or making a small garden. Discuss the space and light available, easy first plants, routines, expectations, common worries, and what would make the project satisfying without assuming the other speaker grows plants. |
| s4 | Have a relaxed conversation about finding a hobby that could be continued on weekends. Explore desired pace, indoor or outdoor options, social or solitary activities, cost and learning effort, ways to begin, and what would make the hobby sustainable. |
| s5 | Have a relaxed conversation about making morning or evening routines more comfortable and useful. Discuss current friction, energy, time, small habits, realistic tradeoffs, and ways to test changes without making the routine rigid. |

This is the script I used to pull the persona and topic prompts out of the paper's HTML (I should probably find a better way):

```python
page = BeautifulSoup(requests.get("https://arxiv.org/html/2610.34991", timeout=60).text, "html.parser")
tables = {}
for fig in page.find_all("figure"):
    cap = fig.find("figcaption")
    cap = cap.get_text(" ", strip=True).lower() if cap else ""
    for kind in ("persona", "topic"):
        if kind not in tables and "verbatim" in cap and f"{kind} instruction" in cap:   # first match = test set
            tables[kind] = [[" ".join(c.get_text(" ", strip=True).split()) for c in row.find_all(["td", "th"])]
                            for row in fig.find_all("tr")][1:]
assert len(tables["persona"]) == 3 and len(tables["topic"]) == 10
for i in range(5):
    persona, topic = tables["persona"][i % 3], tables["topic"][i]
    save(f"s{i + 1}.json", {"persona": persona[-1], "topic": topic[-1]})
    print(f"s{i + 1}", "|", persona[0], "|", topic[0])
```

Each conversation took about 20 minutes of GPU time, plus about 15 minutes of setup per session. To make the runs as seamless as possible, the notebook picks up from where the last run left off, in case Colab kills us in between ![sticker-left](stickers/27-knife.png)(as it so lovingly does sometimes, to see if we're okay and not asleep). Free GPU time ran out twice over the five runs. Every conversation and its scores are saved to Google Drive, so the audio can be retrieved anytime.

**The results**

One out of five conversations was good. The rest withered away at different points.

I decided before the runs that a conversation "holds" if every minute from 2 to 7 is scored at 0.60 or higher.

| Run | Holds? | Lowest Spk sim, min 2–7 | First minute below 0.60 | First minute CQ ≤ 2 | Stopped answering at |
|---|---|---|---|---|---|
| s1 | No | 0.268 | 3 | 3 | 6:20 |
| s2 | **Yes** | 0.655 | 8 | 9 | 9:19 |
| s3 | No | 0.465 | 5 | 4 | 8:20 |
| s4 | No | 0.399 | 6 | 7 | 9:25 |
| s5 | No | 0.310 | 5 | 3 | 4:39 |

Here is the voice score for every minute (blank means too little speech to score):

| Minute | s1 | s2 | s3 | s4 | s5 |
|---|---|---|---|---|---|
| 2 | 0.708 | 0.776 | 0.700 | 0.742 | 0.738 |
| 3 | 0.506 | 0.749 | 0.661 | 0.721 | 0.726 |
| 4 | 0.268 | 0.742 | 0.692 | 0.687 | 0.654 |
| 5 | | 0.698 | 0.465 | 0.658 | 0.310 |
| 6 | | 0.714 | | 0.502 | |
| 7 | | 0.655 | | 0.399 | |
| 8 | | 0.594 | | 0.108 | |
| 9 | | 0.492 | | | |

In minute 2 the five runs average **0.733**, the paper's exact figure. After that they fall faster than the paper's average. That's partly expected: the paper pools up to 84 conversations, and its later minutes only include the conversations that were still talking. Every one of my runs eventually stopped answering the user, between 4:39 and 9:25.

**What the numbers show**

1. **The voice slipped when the model got stuck repeating itself.** In every failed run, the judge's notes describe a repetitive loop in the same minutes the voice score fell. s1 looped on "I agree that can make a difference" in minutes 3–4. s3 looped in minutes 3–4. s4 looped on "I do try to get into that" in minutes 7–8, over a dozen times in one minute. s5 looped in minutes 3–5. Even s2, the good run, turned repetitive in minute 8, the same minute it dropped below 0.60. 
2. **Loops often meant the model held the user captive.** ![sticker-inline](stickers/07-gun.png) In s1 minutes 3–4 and s5 minute 3, PersonaPlex spoke for the full 60 seconds and the user got no turn at all.
3. **Voice and meaning did not fail in a fixed order.** In s3, conversation quality fell to 2 by minute 4 while the voice was still at 0.692. In s4 it was the other way round: the voice fell to 0.502 in minute 6 while the judge still gave a 3.
4. **A low WER does not mean the model made sense.** s4's minutes 6–7 have a WER of 0.0% and 0.4% while the model looped on one phrase. WER only checks that the audio matches the model's own text, and a loop matches perfectly.
5. **Runs varied a lot under identical settings.** s1 lost its voice by minute 3 and stopped answering at 6:20. s2 held to minute 7 and answered until 9:19. With five runs, this spread is as large as any effect my changes could have had.

**Things I noticed while listening**

The numbers don't capture everything, so I listened to the conversations too.

Major problems:
![sticker-left](stickers/21-you-can-do-better.png)
1. **A lot of repetition.** This lines up with the judge's notes above.
2. **The voice goes deeper first, and breathier later** (so creepy!)
3. **It interrupts the user sometimes.** The FTO numbers agree. In s2, the median gap between the user finishing and the model starting stayed between −117 and −388 ms, so it usually started talking before the user had finished.
4. **Static creeps in as time goes on.**
5. **It's a bit reckless.** It's an open model with few guardrails, and it will happily say things a commercial assistant would avoid.
6. **The model sighs and laughs**, way too much like a real person.
7. **Biases from its data show through.** At one point it said outright that it "doesn't like American food". It's a funny line, but it's also a reminder that the opinions come from somewhere.

Good things:

1. **The model sighs and laughs**, way too much like a real person. The imperfections add to the humanness. (Yes, I think it belongs on both lists.)
2. **It retrieves relevant information quite quickly.**
3. **It responds directly to the question** the user asked, instead of simply dumping information.
4. **It doesn't mind answering like a human.** Good if we want it to cosplay as a human.



**Limitations**

- **Five conversations is a small sample.** That's why I report each run separately next to the paper's average, rather than an average of five.
- **8-bit is not the paper's setup.** I didn't do a full-precision run, so I can't say whether quantization made drift better or worse.
- **Gemini is not Qwen.** Changing the user's LLM changes what PersonaPlex hears.
- **ECAPA does not measure identity alone.** Emotion, noise and repetitive prosody can lower its score without the speaker changing (see my [last post](#research/audio/speaker-drift-source-features) for how much the microphone alone can matter). A steady voice scores about 0.86, not 1.0, so it's best to compare each run with its own early minutes.
- **Late minutes are sparse.** Minutes with less than 5 seconds of speech aren't scored, so the late numbers only describe the conversations still talking.



[^dmlsd]: Kim, J., et al. (2026). *Diagnosing and Mitigating Long-Session Degradation in Full-Duplex Speech Models*. [arXiv:2610.34991](https://arxiv.org/abs/2610.34991). [Project page](https://kimjunho333.github.io/dmlsd-fdsm/)
[^dmlsdcode]: [KIMJUNHO333/dmlsd-fdsm-code](https://github.com/KIMJUNHO333/dmlsd-fdsm-code), the paper's simulator and evaluation code.
[^personaplex]: NVIDIA. *PersonaPlex*. [arXiv:2602.06053](https://arxiv.org/abs/2602.06053). [Model card](https://huggingface.co/nvidia/personaplex-7b-v1)
[^moshi]: Défossez, A., et al. (2024). *Moshi: a speech-text foundation model for real-time dialogue*. Kyutai. [arXiv:2410.00037](https://arxiv.org/abs/2410.00037)
[^ecapa]: Desplanques, B., Thienpondt, J., & Demuynck, K. (2020). *ECAPA-TDNN: Emphasized Channel Attention, Propagation and Aggregation in TDNN Based Speaker Verification*. Interspeech 2020. [arXiv:2005.07143](https://arxiv.org/abs/2005.07143)
[^llmint8]: Dettmers, T., Lewis, M., Belkada, Y., & Zettlemoyer, L. (2022). *LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale*. NeurIPS 2022. [arXiv:2208.07339](https://arxiv.org/abs/2208.07339)
