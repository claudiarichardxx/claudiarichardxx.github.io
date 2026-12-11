**What Are We Actually Training Code Models On?**

Instruction tuning has been consistently improving the performance of
code-generating models. Benchmarks go up, newer models outperform older
ones, and metrics like pass@k show clear gains. But once you look past
the results, a more important question starts to emerge:

**What exactly is changing during this process - data, objectives, or
something deeper?**

Because if performance is improving, something in the pipeline is doing
most of the work. And it is rarely just one thing.

**Data: More Isn't Always Better**

A large part of a model's capability comes from the data it is trained
on. But in code generation, the differences between datasets are not
just about size, they are about **structure and complexity**.

Some commonly used datasets include:

- **CodeAlpaca**:[^codealpaca] a synthetic instruction dataset where each sample
  contains an *instruction, input, and output*, generated using models
  like GPT

- **CommitPack (CommitPackFT)**:[^octopack] derived from GitHub commits, pairing
  code changes with commit messages

- **OASST**:[^oasst] a multi-turn conversational dataset, with limited code
  content

- **CodeSearchNet**:[^codesearchnet] code paired with natural language descriptions from
  GitHub repositories

| Dataset             | Size          | Contents                          | Models/papers |
|---------------------|---------------|-----------------------------------|---------------|
| CommitPackFT        | 702,062 (70k) | GitHub commits                    | OctoCoder[^octopack]     |
| OASST               | 8,587 (8k)    | Multi-turn chat dialogues, only a few code lines | OctoCoder[^octopack] |
| CodeAlpaca          | 20k           | Self-Instruct                     | CodeAlpaca[^codealpaca]    |
| Evolved Alpaca      | 78k           | CodeAlpaca + Evol-Instruct        | WizardCoder[^wizardcoder]   |
| CodeSeaXDataset     | 19,915 (19.9k)| CodeSearchNet (GitHub) + Self-Instruct | WaveCoder[^wavecoder] |
| CodeExercise-Python | 27k           | Self-Instruct                     | MFTCoder[^mftcoder]      |

At a glance, these datasets differ in format. But the more important
difference is how much **reasoning** they demand.

Synthetic datasets like CodeAlpaca are effective for teaching models how
to follow instructions. But they often lack the depth required for
solving structured problems. But could we find a better dataset that
teaches handling edge cases, optimizing complexity, and reasoning under
constraints? Something like the **LeetCode** dataset?

So the question becomes:

**If a model is trained mostly on simpler instruction datasets, can it
truly generalize to harder problems?**

**Synthetic Data: Scaling Intelligence or Reinforcing Patterns?**

A significant portion of instruction tuning relies on synthetic data
generation.

Methods like *Self-Instruct*[^selfinstruct] and *Evol-Instruct* expand[^wizardlm] datasets by
generating new instructions from existing ones. Evol-Instruct, for
example, iteratively increases the complexity, breadth, or simplicity of
instructions, creating multiple variations per sample.

This approach is efficient. It removes the need for manual annotation
and scales quickly.

But it introduces a subtle concern:

**If models are generating training data for other models, are we
improving quality, or just reinforcing existing patterns?**

There is some evidence that smarter data selection may matter more than
scale. The LESS method (*Low-rank Gradient Similarity Search*) selects
only a subset of training data based on gradient similarity. Models
fine-tuned on just **5% of carefully selected data** have been shown to
outperform models trained on the full dataset.[^less]

Which shifts the question again: **Is better data selection more
important than more data?**

**Instruction Tuning: Why Do We See Such Large Gains?**

Instruction tuning changes how models interpret inputs. Instead of
learning generic patterns, they learn to follow explicit instructions.

The impact is significant:

- **OctoCoder** → \~38% improvement over base StarCoder[^octopack]

- **WaveCoder** → \~29.2% improvement over DeepSeekCoder-Instruct[^wavecoder]

- **WizardCoder** → \~23.7% improvement over StarCoder[^wizardcoder]

- **MFTCoder** → \~17.07% improvement over CodeLlama[^mftcoder]

These improvements are measured using *pass@k*, which evaluates whether
at least one of *k* generated outputs passes all test cases.[^codex]

Some approaches focus on improving the **data** (e.g., Evol-Instruct),
others modify the **training objective** (e.g., Instruction Modelling,[^im]
Code Comparison Tuning)[^cct], while some introduce **reinforcement learning**
methods like PPO[^ppo] or improve efficiency using parameter-efficient
techniques like LoRA.[^lora]

Rather than a single improvement, instruction tuning appears to be a
combination of multiple smaller design choices, some choices like data
appear to be making a huge difference.

[^codealpaca]: Chaudhary, S. (2023). *Code Alpaca: An Instruction-following LLaMA model for code generation*. [github.com/sahil280114/codealpaca](https://github.com/sahil280114/codealpaca)
[^octopack]: Muennighoff, N., et al. (2024). *OctoPack: Instruction Tuning Code Large Language Models*. ICLR 2024. (Introduces CommitPack, CommitPackFT and OctoCoder; uses a filtered OASST subset of 8,587 samples.) [arXiv:2308.07124](https://arxiv.org/abs/2308.07124)
[^oasst]: Köpf, A., et al. (2023). *OpenAssistant Conversations: Democratizing Large Language Model Alignment*. NeurIPS 2023 Datasets and Benchmarks. [arXiv:2304.07327](https://arxiv.org/abs/2304.07327)
[^codesearchnet]: Husain, H., et al. (2019). *CodeSearchNet Challenge: Evaluating the State of Semantic Code Search*. [arXiv:1909.09436](https://arxiv.org/abs/1909.09436)
[^wizardcoder]: Luo, Z., et al. (2024). *WizardCoder: Empowering Code Large Language Models with Evol-Instruct*. ICLR 2024. [arXiv:2306.08568](https://arxiv.org/abs/2306.08568)
[^wavecoder]: Yu, Z., et al. (2024). *WaveCoder: Widespread And Versatile Enhanced Instruction Tuning with Refined Data Generation*. ACL 2024. (Introduces CodeSeaXDataset, 19,915 instructions.) [arXiv:2312.14187](https://arxiv.org/abs/2312.14187)
[^mftcoder]: Liu, B., et al. (2024). *MFTCoder: Boosting Code LLMs with Multitask Fine-Tuning*. KDD 2024. (Releases CodeExercise-Python-27k.) [arXiv:2311.02303](https://arxiv.org/abs/2311.02303)
[^selfinstruct]: Wang, Y., et al. (2023). *Self-Instruct: Aligning Language Models with Self-Generated Instructions*. ACL 2023. [arXiv:2212.10560](https://arxiv.org/abs/2212.10560)
[^wizardlm]: Xu, C., et al. (2024). *WizardLM: Empowering Large Language Models to Follow Complex Instructions*. ICLR 2024. (Introduces Evol-Instruct.) [arXiv:2304.12244](https://arxiv.org/abs/2304.12244)
[^less]: Xia, M., Malladi, S., Gururangan, S., Arora, S., & Chen, D. (2024). *LESS: Selecting Influential Data for Targeted Instruction Tuning*. ICML 2024. [arXiv:2402.04333](https://arxiv.org/abs/2402.04333)
[^codex]: Chen, M., et al. (2021). *Evaluating Large Language Models Trained on Code*. (Introduces Codex and the HumanEval benchmark, and the unbiased pass@k estimator.) [arXiv:2107.03374](https://arxiv.org/abs/2107.03374)
[^im]: Shi, Z., Yang, A. X., Wu, B., Aitchison, L., Yilmaz, E., & Lipani, A. (2024). *Instruction Tuning With Loss Over Instructions*. NeurIPS 2024. (Introduces Instruction Modelling; finds it helps most with long instructions and short outputs, or small datasets.) [arXiv:2405.14394](https://arxiv.org/abs/2405.14394)
[^cct]: Jiang, Y., He, Q., Zhuang, X., & Wu, Z. (2024). *Code Comparison Tuning for Code Large Language Models*. [arXiv:2403.19121](https://arxiv.org/abs/2403.19121)
[^ppo]: Schulman, J., et al. (2017). *Proximal Policy Optimization Algorithms*. [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
[^lora]: Hu, E. J., et al. (2022). *LoRA: Low-Rank Adaptation of Large Language Models*. ICLR 2022. [arXiv:2106.09685](https://arxiv.org/abs/2106.09685)
