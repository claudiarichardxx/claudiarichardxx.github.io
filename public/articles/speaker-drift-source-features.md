**Can the voice source tell us who is speaking? Testing glottal and cepstral features against speaker embeddings**

Text-to-speech systems and audio language models have a quiet failure
mode: the voice changes partway through. A sentence starts as one
speaker and ends sounding a little like someone else. It might be a
slightly different pitch, a breathier quality, or a different "colour"
to the voice. This is usually called **speaker drift**, and detecting
it automatically is harder than it sounds.

The standard tool for "is this the same person?" is a neural speaker
embedding such as ECAPA. You embed two pieces of audio, take the cosine
similarity, and threshold it. It works well. But it does not tell you
*what* changed, and it was trained specifically to ignore many of the
things that drift is made of.

So I wanted to test an older idea. Speech scientists have spent decades
measuring the **voice source**, the sound produced at the vocal folds
before the throat and mouth shape it. Pitch, breathiness, the shape of
each glottal pulse. Can these hand-crafted, interpretable features tell
same-speaker pairs from different-speaker pairs as well as a neural
embedding can?

Short answer: no. The way they fail is still useful, though, and one
result that looked strong turned out to be measuring the microphone.

**A quick detour: the source-filter model**

Speech can be modelled as two parts multiplied together in the frequency
domain:

- **The source:** air pushed through the vibrating vocal folds produces
  a train of pulses. Its rate is the fundamental frequency (F0, heard as
  pitch). Its *shape* (how abruptly the folds close, how long they stay
  open) controls how quickly the harmonics fall off with frequency. This
  is called **spectral tilt**, and it is a large part of what makes a
  voice sound pressed, modal, or breathy.
- **The filter:** the vocal tract (throat, mouth, lips) acts as a
  resonator. Its resonances are the formants, and they mostly encode
  *which sound* is being said, plus the speaker's anatomy.

In a spectrum you can see both at once. The **fine structure** is the
comb of harmonics spaced at F0, which comes from the source. The
**envelope** is the smooth shape over those harmonics, which comes mostly
from the filter.

**Cepstrum, mel spectrogram and MFCC (and why the difference matters)**

These three get mixed up constantly, so it is worth being precise:

- **Cepstrum:** take the log of the spectrum, then apply an *inverse*
  FFT. Because the log turns "source × filter" into "source + filter",
  the two separate along the new axis (quefrency). The smooth envelope
  lands at low quefrency. The harmonic comb produces a peak at 1/F0 (for
  normal voices, roughly 3–16 ms).
- **Mel spectrogram:** forward FFT, then a mel filterbank, then a log.
  There is no inverse transform.
- **MFCC:** mel spectrogram followed by a DCT. This is effectively a
  mel-warped cepstrum.

The mel filterbank uses wide bands at higher frequencies, which smears
individual harmonics above roughly 1 kHz. A model that only sees log-mel
features (as most audio language models do) gets source information
indirectly at best.

One more subtlety: glottal pulse *shape* shows up mostly as spectral
tilt, and tilt is a smooth, low-quefrency feature. It sits in the same
part of the cepstrum as the vocal tract. **The cepstrum alone cannot
isolate the glottal pulse shape.** To do that you need to remove the
vocal tract first, which is what **glottal inverse filtering** does.

**The features I tested**

All features are compared as the absolute difference between the two
clips in a pair (negated, so higher always means "more likely the same
speaker").

*Praat measures (via parselmouth):*

- **F0 mean:** average pitch.
- **H1–H2:** level difference between the first two harmonics, a classic
  breathiness and open-quotient proxy.
- **H1–A3:** first harmonic against energy near the third formant, a
  spectral tilt measure.
- **CPPS:** smoothed cepstral peak prominence, a well-known measure of
  how periodic (non-breathy, non-noisy) a voice is.

*Cepstral features (40 ms voiced frames, median per clip):*

- **cep_f0:** the position of the cepstral peak (a pitch estimate).
- **cep_peak:** the height of that peak above a straight trend line
  (CPP-style).
- **cep_env:** the first 13 real-cepstrum coefficients, a description of
  the spectral envelope. Pair score is Euclidean distance.

*Glottal inverse filtering (IAIF, Alku 1992):*

- **NAQ:** normalized amplitude quotient, which describes how abruptly
  the glottis closes.
- **QOQ:** quasi-open quotient, the fraction of each cycle the glottis is
  effectively open.
- **Flow H1–H2:** H1–H2 measured on the estimated glottal flow itself,
  with the vocal tract removed.

*The reference:* ECAPA-TDNN (SpeechBrain `spkrec-ecapa-voxceleb`,
192-dimensional), cosine similarity.

**Checking the tools before trusting them**

Before running anything on real speech, I generated synthetic vowels
from a known glottal pulse and checked that each feature moves the way
theory says it should.

- Increasing the open quotient from 0.4 → 0.6 → 0.8 raised NAQ from
  0.10 → 0.15 → 0.20 and flow H1–H2 from 3 → 8 → 15 dB. Both moved in the
  right direction.
- Changing the vowel from /a/ to /i/ with the same source left NAQ
  unchanged (0.154). The inverse filter really was removing the vocal
  tract.
- Adding noise dropped `cep_peak` from 33 to 19 dB, and Praat's CPPS went
  18.5 → 10.8 → 5.8 dB.
- IAIF over-estimates NAQ by about 15–20%. That is fine for comparing two
  speakers but means the absolute values should not be taken literally.

This step also caught a real bug. My original call to Praat's
`Get CPPS` passed 8 of its 11 arguments, so CPPS came back as NaN for
every single clip. The error message was "left Trend line quefrency
range should be a number", which did not obviously point at the problem.
The old averaging window (0.02 s) would also have smeared the 3–16 ms
cepstral peak. It is a good reminder that a column of NaNs averaged
away quietly can look exactly like a weak feature.

I also want to be upfront that my Praat H1–H2 and H1–A3 are rough. They
use the whole-utterance spectrum at the bin nearest mean F0, and "A3" is
a fixed 3000 Hz bin rather than the actual third formant.

**Choosing data that cannot be cheated**

My first dataset was DailyTalk, and I dropped it. It has only two voice
actors, one male and one female. "Different speaker" pairs drawn across
conversations were often the same person, so the labels were noisy, and
pairs within a conversation were always male versus female. Any feature
that detects gender, F0 above all, would look like a great speaker
identifier.

So I switched to the **AMI Meeting Corpus** (test split): 16 meetings,
16 speakers, 600 clips of at least 2 seconds, capped at 10 per speaker
per meeting. From these I built:

- **80 same-speaker pairs:** same meeting, different turns.
- **80 different-speaker pairs:** same meeting, **same gender**.

Restricting negatives to the same gender forces every feature to
distinguish people who sound broadly alike, which is the realistic case
for drift.

I ran everything twice: once on the **individual headset mics** (`ihm`)
and once on the **single shared distant mic** (`sdm`). That second run
turned out to be the most important part of the experiment.

**Results**

ROC-AUC over 160 pairs (0.5 is chance). The 95% confidence intervals are
roughly ±0.03 for ECAPA and ±0.08 for the weaker features, so small
differences between the weaker features are not meaningful.

| Metric | Headset mics (ihm) | Shared mic (sdm) |
|---|---|---|
| **ECAPA cosine** | **0.952** | **0.893** |
| F0 mean Δ | 0.550 | 0.506 |
| H1–H2 Δ | 0.583 | 0.541 |
| H1–A3 Δ | 0.635 | 0.591 |
| CPPS Δ | 0.519 | 0.560 |
| cep_f0 Δ | 0.610 | 0.686 |
| cep_peak Δ | 0.656 | 0.608 |
| cep_env distance | 0.880 | 0.650 |
| NAQ Δ | 0.592 | 0.581 |
| QOQ Δ | 0.656 | 0.498 |
| Flow H1–H2 Δ | 0.644 | 0.667 |

**Finding 1: the microphone was doing most of the work**

On the headset run, `cep_env` scored 0.88, close to ECAPA. For a moment
it looked like a cheap, interpretable speaker feature.

Then I looked at how the pairs were built. With individual headsets,
same-speaker pairs **always** share a microphone and different-speaker
pairs **never** do. A clip-averaged cepstral envelope captures the
frequency response of the microphone along with the voice. So `cep_env`
could score well just by recognising headsets.

The shared-mic run tests this directly: everyone is recorded through
the same channel. `cep_env` dropped from 0.88 to **0.65**. ECAPA only
dropped from 0.95 to 0.89. Most of that 0.88 was the channel, not the
voice.

This kind of confound is easy to miss. Any time the labels correlate
with the recording setup, a feature can "work" for the wrong reason.

**Finding 2: voice source features are weak speaker identifiers**

Across both runs, the source features sit between 0.50 and 0.69 AUC.
That is better than chance in some cases but far from useful on its own.

The reason is that voice quality varies a lot *within* one person. The
same speaker is breathier in one turn, more pressed in the next, louder
when they disagree with someone. Across turns, that variation is about as
large as the difference between two same-gender speakers. These features
describe *how* someone is speaking right now more than *who* they are.

It is also worth saying clearly that `cep_env` is essentially an
MFCC-like feature: vocal tract, plus glottal tilt, plus channel. It is
not a glottal measure, and there is nothing novel about it.

**So why not just use ECAPA for everything?**

ECAPA won comfortably. But for drift detection specifically, it has real
limitations:

- **It is trained to be invariant to exactly what drift often is.**
  Speaker-verification training teaches the model to ignore emotion,
  voice quality and channel changes within a speaker. A TTS voice that
  turns breathy halfway through may still embed as "the same person".
- **It does not explain anything.** A cosine of 0.31 says something
  changed. It does not say whether that was pitch, breathiness, or
  timbre.
- **It needs a few seconds of audio** to be reliable, which limits how
  finely it can localise a change.
- **Its threshold is not stable.** The best threshold (Youden's J) was
  0.344 on headsets and 0.262 on the shared mic, a large shift from
  changing the microphone alone. Those thresholds were also picked on
  the same pairs they were evaluated on, so the operating points
  (TPR 0.86 / FPR 0.0 and TPR 0.79 / FPR 0.1) are optimistic.

The position I have come to is: **embeddings detect drift, source
features explain it.** Use the embedding to flag that something changed,
then use interpretable source measures to describe what changed.

**A note on a related paper**

Huang et al., *"A Novel Automatic Framework for Speaker Drift Detection
in Synthesized Speech"* (ICASSP 2026, arXiv 2604.06327) tackles the same
problem. They split each utterance into three segments, embed each with
Wav2Vec2, compute the cosine similarity between adjacent segments, and
then give those two numbers to an LLM, which decides whether drift
occurred. They report GPT-4o reaching 90.7% F1, against roughly 0.62 F1
for a fixed 0.90 similarity threshold, on 128 synthetic samples (an
unnamed TTS model, with drift created by cross-fade morphing).

I think the comparison is weaker than it looks:

- **The LLM only sees two numbers** (sim₁₂, sim₂₃). It cannot do better
  than the best possible classifier on those two numbers, which can be
  found directly.
- **The threshold baseline was not tuned.** The paper itself reports the
  classes overlapping around 0.77–0.80, so a fixed 0.90 threshold is
  set up to lose.
- **Obvious baselines are missing:** a tuned threshold and a logistic
  regression with cross-validation. The paper's own Theorem 1 is a
  guarantee for a threshold classifier.
- **No speaker-verification embedding** such as ECAPA was tested, even
  though Wav2Vec2 is not trained for speaker identity.
- **n = 128** gives about ±8 points of uncertainty on the headline
  number.

None of this means the idea is wrong. It means the evidence does not
yet show the LLM adds anything over a simple classifier.

**What I would do next**

- Evaluate source features as a "what changed" layer on top of embedding
  similarity, on **real** TTS drift rather than meeting speech.
- Report DeLong tests or bootstrap confidence intervals for AUC
  differences, and pick thresholds on a held-out split.
- Compute the same source features from **log-mel only**, the
  representation audio language models actually see, and measure how
  much is lost.

**Takeaways**

1. Check whether your labels correlate with the recording setup. My best
   hand-crafted feature was mostly a microphone detector.
2. Build negatives that are hard. Same-gender pairs stop pitch from
   winning by detecting gender.
3. Validate feature extractors on synthetic data with a known answer
   before running them on real speech. It caught a silent NaN bug.
4. Voice source features vary too much within a speaker to identify
   speakers, which is exactly why they could be useful for describing
   how a voice has drifted.

*The full experiment is in this
[notebook on GitHub](https://github.com/claudiarichardxx/audio-ai-experiments/blob/main/notebooks/Audio_AI_experiments_metric_evaluation.ipynb).*
