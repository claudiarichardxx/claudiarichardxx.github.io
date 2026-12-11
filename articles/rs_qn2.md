**Does Fine-Tuning Actually Improve Code Models?**

Instruction tuning and parameter-efficient methods like LoRA and QLoRA[^lora][^qlora]
are widely used today. Most modern pipelines include some form of
fine-tuning.

But this leads to a very basic question that is often overlooked:

**Does fine-tuning actually improve performance over the base model?**

Or are pretrained models already strong enough that fine-tuning only
adds marginal gains?

------------------------------------------------------------------------

**Setting Up the Comparison**

To answer this, the performance of fine-tuned models was compared
against their original, non-fine-tuned versions.

The setup is straightforward:

- Base models:

  - **CodeLlama-Python-7B**

  - **CodeLlama-Instruct-7B**[^codellama]

- Fine-tuning method:

  - **Instruction Tuning using QLoRA**[^qlora]

  - LoRA rank = 100

  - Batch size = 2

  - 3 training epochs

- Dataset used for fine-tuning:

  - **LeetCode**

- Evaluation datasets:

  - **HumanEval**[^codex]

  - **MBPP**[^mbpp]

For MBPP, both:

- **0-shot** (no examples in prompt)

- **3-shot** (three input-output examples provided)[^gpt3]  
  were evaluated.

The “no fine-tuning” results were taken from the original CodeLlama
paper.[^codellama]

------------------------------------------------------------------------

**Results on HumanEval**

**Table: HumanEval Performance (pass@1)**

| **Model**             | **Without FT (%)** | **With Instruction Tuning (%)** |
|-----------------------|--------------------|---------------------------------|
| CodeLlama-Python-7B   | 38.4               | **44.512**                      |
| CodeLlama-Instruct-7B | 34.8               | **37.19**                       |

------------------------------------------------------------------------

**What Changes After Fine-Tuning?**

The improvement is clear, but not uniform.

- **CodeLlama-Python-7B** improves significantly:

  - from **38.4 → 44.512**

  - a gain of ~6 points

- **CodeLlama-Instruct-7B** improves more modestly:

  - from **34.8 → 37.19**

This difference is interesting.

The Python-specific model benefits more from fine-tuning on LeetCode.
This suggests that:

- models already aligned for code generation can extract more value from
  structured datasets

- instruction-tuned base models may already be partially optimized for
  such tasks

Which leads to a subtle question:

**Does fine-tuning help more when the base model is specialized, or when
it is general?**

------------------------------------------------------------------------

**Results on MBPP**

**Table: MBPP Performance (pass@1)**

| **Model**             | **Without FT (%)** | **0-shot (%)** | **3-shot (%)** |
|-----------------------|--------------------|----------------|----------------|
| CodeLlama-Python-7B   | 47.6[^codellama]   | 49.0           | **51.6**       |
| CodeLlama-Instruct-7B | 44.4               | 44.6           | **45.4**       |

------------------------------------------------------------------------

**What Do These Results Tell Us?**

The pattern from HumanEval continues here.

For **CodeLlama-Python-7B**:

- performance improves in both settings

- the improvement is stronger in **3-shot evaluation (51.6%)**,
  suggesting that the model benefits from both fine-tuning *and*
  additional context

For **CodeLlama-Instruct-7B**:

- improvements are smaller

- the model already performs reasonably well without fine-tuning

This again points to an interesting observation:

**Fine-tuning does not impact all models equally.**

Its effectiveness depends on:

- how the base model was trained

- how aligned it already is with instruction-following tasks

- and how well the dataset complements its strengths

------------------------------------------------------------------------

**A More Important Insight**

Across both datasets, one pattern is consistent:

**Fine-tuning improves performance across all settings.**

But the magnitude of improvement varies.

This suggests that fine-tuning is not just adding new knowledge. It is
likely:

- reinforcing existing patterns

- aligning the model more closely with evaluation tasks

- improving how it interprets instructions

------------------------------------------------------------------------

**Where Does Parameter Efficiency Come In?**

All improvements here were achieved using **QLoRA**, a
parameter-efficient fine-tuning method.

This is important.

Because traditionally, improving performance required **full fine-tuning
(FFT)**, which:

- updates all model parameters

- requires significant compute and memory[^lora]

But here:

- only a small subset of parameters is updated

- yet measurable improvements are achieved

This reinforces an idea that has been appearing repeatedly:

**Pretrained models already contain most of the required knowledge.[^lima][^aghajanyan]
Fine-tuning simply helps extract it more effectively.**

------------------------------------------------------------------------

**Final Thought**

Fine-tuning clearly improves performance—but it does not do so
uniformly.

Some models benefit significantly. Others show smaller gains.

This suggests that fine-tuning is not a universal solution, but a
**context-dependent tool**, whose effectiveness depends on:

- the base model

- the dataset

- and the evaluation setting

Which leads to the next natural question:

**If fine-tuning improves performance, how much of that improvement
depends on *how* we fine-tune?**

------------------------------------------------------------------------

[^lora]: Hu, E. J., et al. (2022). *LoRA: Low-Rank Adaptation of Large Language Models*. ICLR 2022. [arXiv:2106.09685](https://arxiv.org/abs/2106.09685)
[^qlora]: Dettmers, T., Pagnoni, A., Holtzman, A., & Zettlemoyer, L. (2023). *QLoRA: Efficient Finetuning of Quantized LLMs*. NeurIPS 2023. [arXiv:2305.14314](https://arxiv.org/abs/2305.14314)
[^codellama]: Rozière, B., et al. (2023). *Code Llama: Open Foundation Models for Code*. [arXiv:2308.12950](https://arxiv.org/abs/2308.12950)
[^codex]: Chen, M., et al. (2021). *Evaluating Large Language Models Trained on Code*. (Introduces Codex and the HumanEval benchmark, and the unbiased pass@k estimator.) [arXiv:2107.03374](https://arxiv.org/abs/2107.03374)
[^mbpp]: Austin, J., et al. (2021). *Program Synthesis with Large Language Models*. (Introduces MBPP, short crowd-sourced Python problems, evaluated with three example problems in the prompt.) [arXiv:2108.07732](https://arxiv.org/abs/2108.07732)
[^gpt3]: Brown, T., et al. (2020). *Language Models are Few-Shot Learners*. NeurIPS 2020. [arXiv:2005.14165](https://arxiv.org/abs/2005.14165)
[^lima]: Zhou, C., et al. (2023). *LIMA: Less Is More for Alignment*. NeurIPS 2023. (The "superficial alignment hypothesis": almost all knowledge is learned in pretraining.) [arXiv:2305.11206](https://arxiv.org/abs/2305.11206)
[^aghajanyan]: Aghajanyan, A., Zettlemoyer, L., & Gupta, S. (2021). *Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning*. ACL 2021. [arXiv:2012.13255](https://arxiv.org/abs/2012.13255)
