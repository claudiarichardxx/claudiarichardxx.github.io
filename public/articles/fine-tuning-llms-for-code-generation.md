# Fine-Tuning LLMs for Code Generation: Lessons Learned

*April 14, 2026*

---

## Introduction

Large Language Models (LLMs) have transformed the landscape of automated code generation. However, out-of-the-box models often struggle with complex, domain-specific programming tasks. Instruction tuning offers a powerful way to bridge this gap — but it traditionally demands significant computational resources.

In this article, I share practical insights from my thesis research on instruction-tuning **CodeLlama** models[^codellama] using **QLoRA** and **PEFT**[^qlora][^peft], achieving meaningful benchmark improvements while reducing compute costs by over 99%.

## The Challenge

Fine-tuning a 7B parameter model typically requires:

- Multiple high-end GPUs
- ~1,351 hours of training time
- ~$4,000 in cloud compute costs

For most researchers and practitioners, this is simply out of reach.

## Our Approach

We applied **QLoRA** (Quantized Low-Rank Adaptation) to fine-tune only **0.37%** of the model's parameters. This approach:

1. **Quantizes** the base model to 4-bit precision[^qlora]
2. **Injects** small trainable adapter layers[^lora]
3. **Trains** only these adapters while keeping the base model frozen

### Key Results

| Metric | Improvement |
|--------|-------------|
| HumanEval pass@1 |[^codex] +6.7% |
| MBPP pass@1 |[^mbpp] +4.0% |
| Failed test cases (unterminated code) | -97.3% |
| Training cost | $4,000 → $15 |
| Training time | 1,351 hours → 5 hours |

## Dataset Design

We created a custom **LeetCode-based dataset** featuring complex problems with Python implementations. Unlike simpler instruction datasets, ours targets:

- Multi-step algorithmic reasoning
- Edge case handling
- Efficient solution patterns

We also used **Llama 3**[^llama3] with the **Evol-Instruct** method[^wizardlm] to generate additional instructions, deliberately avoiding closed-source models like GPT.

## Takeaways

1. **Parameter-efficient methods work.** You don't need to fine-tune every weight to see meaningful gains.
2. **Dataset quality matters more than quantity.** Complex, well-structured training data outperforms larger but simpler datasets.
3. **Failure analysis is underrated.** Our detailed analysis of HumanEval failure cases revealed that most errors came from unterminated code blocks — a problem we reduced by 97.3%.

## What's Next

I'm currently exploring how these techniques can be extended to multi-language code generation and investigating the role of synthetic data quality in downstream performance.

---

*Have questions or want to discuss? Feel free to [reach out](mailto:claudiarichardxx@gmail.com)!*

[^codellama]: Rozière, B., et al. (2023). *Code Llama: Open Foundation Models for Code*. [arXiv:2308.12950](https://arxiv.org/abs/2308.12950)
[^qlora]: Dettmers, T., Pagnoni, A., Holtzman, A., & Zettlemoyer, L. (2023). *QLoRA: Efficient Finetuning of Quantized LLMs*. NeurIPS 2023. [arXiv:2305.14314](https://arxiv.org/abs/2305.14314)
[^peft]: Mangrulkar, S., et al. (2022). *PEFT: State-of-the-art Parameter-Efficient Fine-Tuning methods*. [github.com/huggingface/peft](https://github.com/huggingface/peft)
[^lora]: Hu, E. J., et al. (2022). *LoRA: Low-Rank Adaptation of Large Language Models*. ICLR 2022. [arXiv:2106.09685](https://arxiv.org/abs/2106.09685)
[^codex]: Chen, M., et al. (2021). *Evaluating Large Language Models Trained on Code*. (Introduces Codex and the HumanEval benchmark, and the unbiased pass@k estimator.) [arXiv:2107.03374](https://arxiv.org/abs/2107.03374)
[^mbpp]: Austin, J., et al. (2021). *Program Synthesis with Large Language Models*. (Introduces MBPP, short crowd-sourced Python problems, evaluated with three example problems in the prompt.) [arXiv:2108.07732](https://arxiv.org/abs/2108.07732)
[^llama3]: Grattafiori, A., et al. (2024). *The Llama 3 Herd of Models*. [arXiv:2407.21783](https://arxiv.org/abs/2407.21783)
[^wizardlm]: Xu, C., et al. (2024). *WizardLM: Empowering Large Language Models to Follow Complex Instructions*. ICLR 2024. (Introduces Evol-Instruct.) [arXiv:2304.12244](https://arxiv.org/abs/2304.12244)
