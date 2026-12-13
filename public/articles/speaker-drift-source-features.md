**Can the voice source tell us who is speaking? Testing glottal and cepstral features against speaker embeddings**

*The full experiment is in this
[notebook on GitHub](https://github.com/claudiarichardxx/audio-ai-experiments/blob/main/notebooks/Audio_AI_experiments_metric_evaluation.ipynb).*

*Results sheet: [results](https://github.com/claudiarichardxx/audio-ai-experiments/blob/main/results/comparison%20of%20metrics.xlsx)*


I'm sure you've noticed that text-to-speech systems and audio language models have an obvious failure mode: the voice changes partway through. A sentence starts as one
speaker and ends sounding a little like someone else, a deeper voice most of the time in my experience. It might be a slightly different pitch, a breathier quality, or a different "colour" to the voice. This problem is commonly referred to as **speaker drift**, and detecting it automatically is apparently harder than it sounds, as evidenced by my experiments.

The standard tool for "is this the same person?" is a neural speaker
embedding such as ECAPA[^ecapa]. You embed two pieces of audio, take the cosine
similarity, and threshold it. It works well. But it does not tell you
*what* changed, and it was trained specifically to ignore many of the
things that drift is made of.[^invariance]

So I wanted to test an older idea. Speech scientists have spent decades
measuring the **voice source**, the sound produced at the vocal folds
before the throat and mouth shape it.[^fant] Pitch, breathiness, the shape of
each glottal pulse. Can these hand-crafted, interpretable features tell
same-speaker pairs from different-speaker pairs as well as a neural
embedding can? 

Short answer: no. ![sticker-left](stickers/08-crying-tissue.png) The way they fail is still useful, though, and one result that looked strong at first turned out to be measuring the microphone.

**A quick detour: the source-filter model**

Speech can be modelled as two parts multiplied together in the frequency
domain:[^fant]

- **The source:** air pushed through the vibrating vocal folds produces
  a train of pulses. Its rate is the fundamental frequency (F0, heard as
  pitch). Its *shape* (how abruptly the folds close, how long they stay
  open) controls how quickly the harmonics fall off with frequency. This
  is called **spectral tilt**, and it is a large part of what makes a
  voice sound pressed, modal, or breathy.[^klatt][^hanson]
- **The filter:** the vocal tract (throat, mouth, lips) acts as a
  resonator. Its resonances are the formants, and they mostly encode
  *which sound* is being made, plus the speaker's anatomy.[^peterson]

In a spectrum you can see both at once. The **fine structure** is the
comb of harmonics spaced at F0, which comes from the source. The
**envelope** is the smooth shape over those harmonics, which comes mostly
from the filter.

**Cepstrum, mel spectrogram and MFCC**

- **Cepstrum:** take the log of the spectrum, then apply an *inverse*
  FFT. Because the log turns "source × filter" into "source + filter",
  the two separate along the new axis (quefrency).[^bogert][^oppenheim] The smooth envelope lands at low quefrency. The harmonic comb produces a peak at 1/F0 (for
  normal voices, roughly 3–16 ms).[^noll]
- **Mel spectrogram:** forward FFT, then a mel filterbank, then a log.[^stevens]
  There is no inverse transform.
- **MFCC:** mel spectrogram followed by a DCT. This is effectively a
  mel-warped cepstrum.[^davis]

![sticker-left](stickers/39-dizzy.png) (love the whimsical names, personally wish time here were 'fime' or 'mite' or something)

The mel filterbank uses wide bands at higher frequencies, which smears
individual harmonics above roughly 1 kHz.[^davis] A model that only sees log-mel
features (as most audio language models do)[^whisper] gets source information
indirectly at best.

One more subtlety: glottal pulse *shape* shows up mostly as spectral
tilt, and tilt is a smooth, low-quefrency feature. It sits in the same
part of the cepstrum as the vocal tract. **The cepstrum alone cannot
isolate the glottal pulse shape.** To do that you need to remove the
vocal tract first, which is what **glottal inverse filtering** does.[^alku2011]

**The features I tested**

All features are compared as the absolute difference between the two
clips in a pair (negated, so higher always means "more likely the same
speaker").

*Praat measures (via parselmouth):*[^praat][^parselmouth]

- **F0 mean:** average pitch.
- **H1–H2:** level difference between the first two harmonics, a classic
  breathiness and open-quotient proxy.[^hanson]
- **H1–A3:** first harmonic against energy near the third formant, a
  spectral tilt measure.[^hanson]
- **CPPS:** smoothed cepstral peak prominence, a well-known measure of
  how periodic (non-breathy, non-noisy) a voice is.[^hillenbrand94][^hillenbrand96]

*Cepstral features (40 ms voiced frames, median per clip):*

- **cep_f0:** the position of the cepstral peak (a pitch estimate).
- **cep_peak:** the height of that peak above a straight trend line
  (CPP-style).
- **cep_env:** the first 13 real-cepstrum coefficients, a description of
  the spectral envelope. Pair score is Euclidean distance.

*Glottal inverse filtering (IAIF, Alku 1992):*[^iaif]

- **NAQ:** normalized amplitude quotient, which describes how abruptly
  the glottis closes.[^naq]
- **QOQ:** quasi-open quotient, the fraction of each cycle the glottis is
  effectively open.[^qoq]
- **Flow H1–H2:** H1–H2 measured on the estimated glottal flow itself,
  with the vocal tract removed.

*The reference:* ECAPA-TDNN (SpeechBrain `spkrec-ecapa-voxceleb`,
192-dimensional), cosine similarity.[^speechbrain]

**Checking the tools before trusting them**

![sticker-left](stickers/38-thumbs-up-one.png) Before running anything on real speech, I generated synthetic vowels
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

I also want to be upfront that my Praat H1–H2 and H1–A3 are rough. They
use the whole-utterance spectrum at the bin nearest mean F0, and "A3" is
a fixed 3000 Hz bin rather than the actual third formant.


**Choosing data that cannot be cheated**

My first dataset was DailyTalk[^dailytalk], and I had to drop it after noticing it has only two voice actors, one male and one female. "Different speaker" pairs drawn across
conversations were often the same person, so the labels were noisy, and
pairs within a conversation were always male versus female. Any feature
that detects gender, F0 above all, would look like a great speaker
identifier.

So I switched to the **AMI Meeting Corpus**[^ami] (test split): 16 meetings,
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

ROC-AUC over 160 pairs (0.5 is chance).[^fawcett] The 95% confidence intervals are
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

![sticker](stickers/17-im-proud-of-you.png)
Some features are found to reject the null hypothesis. 

**Finding 1: the microphone was doing most of the work**

On the headset run, `cep_env` scored 0.88, close to ECAPA. For a moment
it looked like a cheap, interpretable speaker feature.

Then I looked at how the pairs were built. With individual headsets,
same-speaker pairs **always** share a microphone and different-speaker
pairs **never** do. A clip-averaged cepstral envelope captures the
frequency response of the microphone along with the voice.[^atal] So `cep_env`
could score well just by recognising headsets.

The shared-mic run tests this directly: everyone is recorded through
the same channel. `cep_env` dropped from 0.88 to **0.65**. ![sticker-left](stickers/00-cute-cry.jpg)ECAPA only
dropped from 0.95 to 0.89. Most of that 0.88 was the channel, not the
voice.

**Finding 2: voice source features are weak speaker identifiers**

Across both runs, the source features sit between 0.50 and 0.69 AUC.
That is better than chance in some cases but far from useful on its own.

The reason could be that voice quality varies a lot *within* one person.[^lee2019] The
same speaker is breathier in one turn, more pressed in the next, louder
when they disagree with someone. Across turns, that variation is about as
large as the difference between two same-gender speakers. These features
describe *how* someone is speaking right now more than *who* they are.


**So why not just use ECAPA for everything?**

ECAPA won comfortably. But for drift detection specifically, it has real
limitations:

- **It is trained to be invariant to exactly what drift often is.**
  Speaker-verification training teaches the model to ignore emotion,
  voice quality and channel changes within a speaker. A TTS voice that
  turns breathy or deep halfway through may still embed as "the same person".
- **It does not explain anything.** A cosine of 0.31 says something
  changed. It does not say whether that was pitch, breathiness, or
  timbre.
- **It needs a few seconds of audio** to be reliable[^poddar], which limits how
  finely it can localise a change.
- **Its threshold is not stable.** The best threshold (Youden's J)[^youden] was
  0.344 on headsets and 0.262 on the shared mic, a large shift from
  changing the microphone alone. Those thresholds were also picked on
  the same pairs they were evaluated on, so the operating points are optimistic.

The position I have come to is: **embeddings detect drift, source
features may explain it.** Use the embedding to flag that something changed,
then use interpretable source measures to describe what changed (although more research is clearly required to be more certain).




[^ecapa]: Desplanques, B., Thienpondt, J., & Demuynck, K. (2020). *ECAPA-TDNN: Emphasized Channel Attention, Propagation and Aggregation in TDNN Based Speaker Verification*. Interspeech 2020. [arXiv:2005.07143](https://arxiv.org/abs/2005.07143)
[^invariance]: Speaker embeddings are trained to tell thousands of speakers apart using recordings that vary in noise, channel and speaking style, often with added noise and reverberation, which pushes them to ignore within-speaker variation. See Snyder, D., et al. (2018). *X-Vectors: Robust DNN Embeddings for Speaker Recognition*. ICASSP 2018; and Chung, J. S., Nagrani, A., & Zisserman, A. (2018). *VoxCeleb2: Deep Speaker Recognition*. Interspeech 2018. [arXiv:1806.05622](https://arxiv.org/abs/1806.05622). The invariance is not complete: Raj, D., et al. (2019). *Probing the Information Encoded in X-vectors*. ASRU 2019. [arXiv:1909.06351](https://arxiv.org/abs/1909.06351)
[^fant]: Fant, G. (1960). *Acoustic Theory of Speech Production*. Mouton, The Hague.
[^klatt]: Klatt, D. H., & Klatt, L. C. (1990). *Analysis, synthesis, and perception of voice quality variations among female and male talkers*. Journal of the Acoustical Society of America, 87(2), 820–857.
[^hanson]: Hanson, H. M. (1997). *Glottal characteristics of female speakers: Acoustic correlates*. Journal of the Acoustical Society of America, 101(1), 466–481.
[^peterson]: Peterson, G. E., & Barney, H. L. (1952). *Control methods used in a study of the vowels*. Journal of the Acoustical Society of America, 24(2), 175–184.
[^bogert]: Bogert, B. P., Healy, M. J. R., & Tukey, J. W. (1963). *The quefrency alanysis of time series for echoes: cepstrum, pseudo-autocovariance, cross-cepstrum and saphe cracking*. In Proceedings of the Symposium on Time Series Analysis, 209–243. Wiley.
[^oppenheim]: Oppenheim, A. V., & Schafer, R. W. (2004). *From frequency to quefrency: A history of the cepstrum*. IEEE Signal Processing Magazine, 21(5), 95–106.
[^noll]: Noll, A. M. (1967). *Cepstrum pitch determination*. Journal of the Acoustical Society of America, 41(2), 293–309.
[^stevens]: Stevens, S. S., Volkmann, J., & Newman, E. B. (1937). *A scale for the measurement of the psychological magnitude pitch*. Journal of the Acoustical Society of America, 8(3), 185–190.
[^davis]: Davis, S. B., & Mermelstein, P. (1980). *Comparison of parametric representations for monosyllabic word recognition in continuously spoken sentences*. IEEE Transactions on Acoustics, Speech, and Signal Processing, 28(4), 357–366. (Introduces MFCCs, with filters spaced linearly below 1 kHz and logarithmically above.)
[^whisper]: For example, Whisper's encoder takes an 80-channel log-mel spectrogram: Radford, A., et al. (2023). *Robust Speech Recognition via Large-Scale Weak Supervision*. ICML 2023. [arXiv:2212.04356](https://arxiv.org/abs/2212.04356). Audio language models such as Qwen-Audio reuse the Whisper encoder: Chu, Y., et al. (2023). *Qwen-Audio*. [arXiv:2311.07919](https://arxiv.org/abs/2311.07919)
[^alku2011]: Alku, P. (2011). *Glottal inverse filtering analysis of human voice production: A review of estimation and parameterization methods of the glottal excitation and their applications*. Sadhana, 36(5), 623–650.
[^praat]: Boersma, P., & Weenink, D. *Praat: doing phonetics by computer* [computer program]. [praat.org](https://www.praat.org)
[^parselmouth]: Jadoul, Y., Thompson, B., & de Boer, B. (2018). *Introducing Parselmouth: A Python interface to Praat*. Journal of Phonetics, 71, 1–15.
[^hillenbrand94]: Hillenbrand, J., Cleveland, R. A., & Erickson, R. L. (1994). *Acoustic correlates of breathy vocal quality*. Journal of Speech and Hearing Research, 37(4), 769–778.
[^hillenbrand96]: Hillenbrand, J., & Houde, R. A. (1996). *Acoustic correlates of breathy vocal quality: Dysphonic voices and continuous speech*. Journal of Speech and Hearing Research, 39(2), 311–321. (Introduces the smoothed CPP, CPPS.)
[^iaif]: Alku, P. (1992). *Glottal wave analysis with pitch synchronous iterative adaptive inverse filtering*. Speech Communication, 11(2–3), 109–118.
[^naq]: Alku, P., Bäckström, T., & Vilkman, E. (2002). *Normalized amplitude quotient for parametrization of the glottal flow*. Journal of the Acoustical Society of America, 112(2), 701–710.
[^qoq]: Drugman, T., Bozkurt, B., & Dutoit, T. (2012). *A comparative study of glottal source estimation techniques*. Computer Speech & Language, 26(1), 20–34. [arXiv:2001.00840](https://arxiv.org/abs/2001.00840). (Defines QOQ, which it credits to Hacki, 1989.)
[^speechbrain]: Ravanelli, M., et al. (2021). *SpeechBrain: A General-Purpose Speech Toolkit*. [arXiv:2106.04624](https://arxiv.org/abs/2106.04624). Model used: [speechbrain/spkrec-ecapa-voxceleb](https://huggingface.co/speechbrain/spkrec-ecapa-voxceleb)
[^dailytalk]: Lee, K., Park, K., & Kim, D. (2023). *DailyTalk: Spoken Dialogue Dataset for Conversational Text-to-Speech*. ICASSP 2023. [arXiv:2207.01063](https://arxiv.org/abs/2207.01063)
[^ami]: Carletta, J., et al. (2005). *The AMI Meeting Corpus: A Pre-announcement*. Machine Learning for Multimodal Interaction (MLMI 2005), LNCS 3869, 28–39.
[^fawcett]: Fawcett, T. (2006). *An introduction to ROC analysis*. Pattern Recognition Letters, 27(8), 861–874.
[^atal]: Atal, B. S. (1974). *Effectiveness of linear prediction characteristics of the speech wave for automatic speaker identification and verification*. Journal of the Acoustical Society of America, 55(6), 1304–1312. (Shows that subtracting the average cepstrum removes the recording channel, the basis of cepstral mean subtraction.)
[^lee2019]: Lee, Y., Keating, P., & Kreiman, J. (2019). *Acoustic voice variation within and between speakers*. Journal of the Acoustical Society of America, 146(3), 1568–1579. [doi:10.1121/1.5125134](https://doi.org/10.1121/1.5125134)
[^poddar]: Poddar, A., Sahidullah, M., & Saha, G. (2018). *Speaker verification with short utterances: a review of challenges, trends and opportunities*. IET Biometrics, 7(2), 91–101.
[^youden]: Youden, W. J. (1950). *Index for rating diagnostic tests*. Cancer, 3(1), 32–35.
[^delong]: DeLong, E. R., DeLong, D. M., & Clarke-Pearson, D. L. (1988). *Comparing the areas under two or more correlated receiver operating characteristic curves: a nonparametric approach*. Biometrics, 44(3), 837–845.
