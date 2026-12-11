**An attempt at a sound introduction to code generating large language
models:**

Code-generating language models like Codex[^codex], and Claude Opus[^claude] have become
surprisingly good at producing working programs from simple prompts. Ask
a model to write a Python function, and it often responds with something
syntactically correct, sometimes even efficient. Have you wondered what
exactly these models are learning, and how they are being trained to do
this so well?

**How are they trained?**

At a high level, these systems are still large language models, similar
to Llama, and GPT,[^llama][^gpt3] trained to predict the next token in a sequence.[^gpt1] The
only difference is the data used for training. Instead of just natural
language, they are exposed to large volumes of code collected from
sources like repositories and documentation.[^thestack][^starcoder] Over time, they begin to
capture patterns; how functions are structured, how variables interact,
how logic flows across a program.

But code is not just another language. It is structured, constrained,
and unforgiving. A single misplaced token can potentially break
everything. So treating code generation as a pure next-token prediction
task already feels like a simplification. The model may learn what
**looks** correct, but does it **understand** what works?

Pretraining gives these models a broad understanding of both language
and code. It allows them to recognize patterns and generate plausible
outputs across a wide range of contexts. However, this generality often
falls short when the task requires precision. A more targeted form of
learning is required for advanced capabilities.

This is where **fine-tuning** comes in. By training the model on
smaller, task-specific datasets[^ulmfit], its behavior can be adjusted toward
particular goals, such as solving programming problems or generating
cleaner code. Fine-tuning is effective, but it also brings up a subtle
concern. If the objective remains the same - predicting the next token,
are we really optimizing for correctness, or just for likelihood? Code
that is likely is not always code that compiles or passes tests.

**Instruction tuning** shifts this dynamic slightly.[^flan] Instead of simply
learning from input-output pairs, the model is trained to respond to
explicit instructions. This changes the interaction from pattern
completion to intent interpretation. Given a prompt like "optimize this
function" or "write a solution with O(n) complexity," the model is
expected to infer what the instruction demands and generate an
appropriate response. This approach has shown strong improvements,
particularly in settings where the model must generalize to unseen
tasks.[^flan][^t0] It becomes more adaptable, more aligned with user intent,[^instructgpt] and
more capable in zero-shot scenarios (where the model is given no examples in the
prompt). But even here, questions remain. How much of this
improvement comes from the structure of the instructions themselves?
Would more complex or more diverse instructions lead to better
reasoning, or simply confuse the model further?

**What are the limitations and research gaps?**

Another practical limitation appears when considering the cost of
fine-tuning. Updating all parameters of a large model is computationally
expensive, often requiring significant hardware resources. This has led
to the development of parameter-efficient fine-tuning methods[^houlsby], which
attempt to adapt models by modifying only a small subset of their
parameters.

One such method is LoRA[^lora], which introduces low-rank matrices into
specific parts of the model instead of updating the full weight space.
This allows the model to capture task-specific behavior with minimal
changes. Building on this idea, QLoRA further reduces resource usage[^qlora] by
storing the frozen base model in 4-bit precision while the low-rank
updates are trained, making it feasible to fine-tune
large models even in constrained environments. If small updates are
enough to adapt these models, how much of the required knowledge is
already present in the pretrained model?[^lima]

Beyond training methods, **prompting strategies** have also been
explored as a way to improve model performance. Techniques like
Chain-of-Thought[^cot] encourage models to generate intermediate reasoning
steps before producing a final answer. While this has shown promise in
mathematical and logical tasks, its effectiveness in code generation is
less clear.[^scot] Generating a detailed reasoning trace for code can be just
as complex as writing the code itself, which somewhat defeats the
purpose.

Alternative approaches attempt to separate reasoning from execution by
introducing a planning phase, where the model first generates a
high-level outline before translating it into code.[^selfplanning] While intuitive,
this introduces new challenges, particularly in evaluating the quality
of the generated plan. If the plan is flawed, the final output is likely
to be flawed as well.

The role of data also becomes critical in this context.
Instruction-tuned models rely heavily on the quality and diversity of
their training datasets. Some approaches use human-annotated
instructions[^oasst], while others generate synthetic data using existing
models.[^selfinstruct] Methods like Evol-Instruct[^wizardlm][^wizardcoder] expand datasets by creating
increasingly complex variations of existing instructions. This can
improve diversity, but it also raises concerns about whether the model
is genuinely learning new patterns or simply reinforcing existing
biases.[^collapse]

**How do we even evaluate code responses?**

Finally, there is the question of how these models are evaluated.
Benchmarks such as HumanEval and MBPP[^codex][^mbpp] are commonly used to measure
performance, often through metrics like pass@k[^codex][^kulal] (percentage of correct
responses that pass the test cases in k tries). These benchmarks provide
a standardized way to compare models, but they do not fully capture what
it means to generate good code. Passing a set of test cases does not
necessarily imply that the solution is efficient, robust, or even
readable.[^evalplus][^effibench]

Taken together, these observations point to an underlying tension in
current approaches to code generation. Models are becoming more capable,
yet the methods used to train and evaluate them often remain rooted in
assumptions borrowed from natural language processing.

[^codex]: Chen, M., et al. (2021). *Evaluating Large Language Models Trained on Code*. (Introduces Codex and the HumanEval benchmark, and the unbiased pass@k estimator.) [arXiv:2107.03374](https://arxiv.org/abs/2107.03374)
[^claude]: Anthropic. *Claude models overview*. [anthropic.com](https://www.anthropic.com/claude)
[^llama]: Touvron, H., et al. (2023). *LLaMA: Open and Efficient Foundation Language Models*. [arXiv:2302.13971](https://arxiv.org/abs/2302.13971)
[^gpt3]: Brown, T., et al. (2020). *Language Models are Few-Shot Learners*. NeurIPS 2020. [arXiv:2005.14165](https://arxiv.org/abs/2005.14165)
[^gpt1]: Radford, A., Narasimhan, K., Salimans, T., & Sutskever, I. (2018). *Improving Language Understanding by Generative Pre-Training*. OpenAI technical report.
[^thestack]: Kocetkov, D., et al. (2022). *The Stack: 3 TB of permissively licensed source code*. [arXiv:2211.15533](https://arxiv.org/abs/2211.15533)
[^starcoder]: Li, R., et al. (2023). *StarCoder: may the source be with you!* [arXiv:2305.06161](https://arxiv.org/abs/2305.06161)
[^ulmfit]: Howard, J., & Ruder, S. (2018). *Universal Language Model Fine-tuning for Text Classification*. ACL 2018. [arXiv:1801.06146](https://arxiv.org/abs/1801.06146)
[^flan]: Wei, J., et al. (2022). *Finetuned Language Models Are Zero-Shot Learners*. ICLR 2022. [arXiv:2109.01652](https://arxiv.org/abs/2109.01652)
[^t0]: Sanh, V., et al. (2022). *Multitask Prompted Training Enables Zero-Shot Task Generalization*. ICLR 2022. [arXiv:2110.08207](https://arxiv.org/abs/2110.08207)
[^instructgpt]: Ouyang, L., et al. (2022). *Training language models to follow instructions with human feedback*. NeurIPS 2022. [arXiv:2203.02155](https://arxiv.org/abs/2203.02155)
[^houlsby]: Houlsby, N., et al. (2019). *Parameter-Efficient Transfer Learning for NLP*. ICML 2019. [arXiv:1902.00751](https://arxiv.org/abs/1902.00751)
[^lora]: Hu, E. J., et al. (2022). *LoRA: Low-Rank Adaptation of Large Language Models*. ICLR 2022. [arXiv:2106.09685](https://arxiv.org/abs/2106.09685)
[^qlora]: Dettmers, T., Pagnoni, A., Holtzman, A., & Zettlemoyer, L. (2023). *QLoRA: Efficient Finetuning of Quantized LLMs*. NeurIPS 2023. [arXiv:2305.14314](https://arxiv.org/abs/2305.14314)
[^lima]: Zhou, C., et al. (2023). *LIMA: Less Is More for Alignment*. NeurIPS 2023. (The "superficial alignment hypothesis": almost all knowledge is learned in pretraining.) [arXiv:2305.11206](https://arxiv.org/abs/2305.11206)
[^cot]: Wei, J., et al. (2022). *Chain-of-Thought Prompting Elicits Reasoning in Large Language Models*. NeurIPS 2022. [arXiv:2201.11903](https://arxiv.org/abs/2201.11903)
[^scot]: Li, J., Li, G., Li, Y., & Jin, Z. (2025). *Structured Chain-of-Thought Prompting for Code Generation*. ACM TOSEM. (Reports that standard chain-of-thought brings only slight improvements on code.) [arXiv:2305.06599](https://arxiv.org/abs/2305.06599)
[^selfplanning]: Jiang, X., et al. (2024). *Self-planning Code Generation with Large Language Models*. ACM TOSEM. [arXiv:2303.06689](https://arxiv.org/abs/2303.06689)
[^oasst]: Köpf, A., et al. (2023). *OpenAssistant Conversations: Democratizing Large Language Model Alignment*. NeurIPS 2023 Datasets and Benchmarks. [arXiv:2304.07327](https://arxiv.org/abs/2304.07327)
[^selfinstruct]: Wang, Y., et al. (2023). *Self-Instruct: Aligning Language Models with Self-Generated Instructions*. ACL 2023. [arXiv:2212.10560](https://arxiv.org/abs/2212.10560)
[^wizardlm]: Xu, C., et al. (2024). *WizardLM: Empowering Large Language Models to Follow Complex Instructions*. ICLR 2024. (Introduces Evol-Instruct.) [arXiv:2304.12244](https://arxiv.org/abs/2304.12244)
[^wizardcoder]: Luo, Z., et al. (2024). *WizardCoder: Empowering Code Large Language Models with Evol-Instruct*. ICLR 2024. [arXiv:2306.08568](https://arxiv.org/abs/2306.08568)
[^collapse]: Shumailov, I., et al. (2024). *AI models collapse when trained on recursively generated data*. Nature, 631, 755–759.
[^mbpp]: Austin, J., et al. (2021). *Program Synthesis with Large Language Models*. (Introduces MBPP, short crowd-sourced Python problems, evaluated with three example problems in the prompt.) [arXiv:2108.07732](https://arxiv.org/abs/2108.07732)
[^kulal]: Kulal, S., et al. (2019). *SPoC: Search-based Pseudocode to Code*. NeurIPS 2019. (Earlier use of pass@k.) [arXiv:1906.04908](https://arxiv.org/abs/1906.04908)
[^evalplus]: Liu, J., Xia, C. S., Wang, Y., & Zhang, L. (2023). *Is Your Code Generated by ChatGPT Really Correct? Rigorous Evaluation of Large Language Models for Code Generation*. NeurIPS 2023. (Shows HumanEval's tests miss many wrong solutions.) [arXiv:2305.01210](https://arxiv.org/abs/2305.01210)
[^effibench]: Huang, D., et al. (2024). *EffiBench: Benchmarking the Efficiency of Automatically Generated Code*. NeurIPS 2024 Datasets and Benchmarks. [arXiv:2402.02037](https://arxiv.org/abs/2402.02037)
