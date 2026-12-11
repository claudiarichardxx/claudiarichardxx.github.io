**Objectives: Are We Optimizing the Right Thing?**


While a wide range of objectives have been explored, it is important to
separate **pretraining** from **fine-tuning**.

During pretraining, models are trained on large datasets using
objectives such as:

- **CLM (Causal Language Modeling)**: predicting the next token in a
  sequence[^gpt1]

- **MLM (Masked Language Modeling)**: predicting randomly masked tokens[^bert]

- **SC (Span Corruption)**: masking spans of text instead of individual
  tokens[^t5]

- **DAE (Denoising Autoencoding)**: reconstructing clean input from
  noisy input[^bart]

- **FIM (Fill-in-the-Middle)**: generating missing code segments within
  context[^fim]

- **CL (Contrastive Learning)**: distinguishing correct vs incorrect
  representations[^unixcoder]

These objectives help the model learn general patterns in language and
code.

![Training objectives overview](/files/objectives.png)

Fine-tuning, however, is much more uniform than it appears.

Most instruction tuning and supervised fine-tuning pipelines still rely
on **next-token prediction**.[^im] The model is trained to generate the
output sequence given an instruction and input. The objective does not
change significantly, the **data format does**.

This introduces two closely related ideas:

- **Instruction Tuning**: training the model on instruction--output
  pairs so it learns to follow tasks[^flan]

- **Instruction Modelling (IM)**: extending this by explicitly modeling
  the instruction itself, applying loss to both instruction and output[^im]

**Beyond Text: Can Models Understand Code Structure?**

One limitation of traditional objectives is that they treat code as
plain text. But code has structure - variables interact, values flow,
and logic follows strict rules.

To address this, several approaches introduce **structure-aware
objectives**.

- **AST (Abstract Syntax Tree)** represents code as a hierarchical
  structure of operations[^aho]

- **DFG (Data Flow Graph)** captures how values move between variables[^graphcodebert]

- **Graph-based models** like GraphCodeBERT incorporate data flow into
  training[^graphcodebert]

- **CodeT5** introduces identifier-aware objectives[^codet5] to help models
  understand variable roles

These methods aim to move beyond surface-level patterns and capture the
underlying semantics of code.

Some approaches modify the architecture itself to support these
representations, while others integrate structure into the training
objective without changing the model design.

The idea is simple:

**If code is structured, why should training ignore that structure?**

The variety of objectives explored in code models is broader than it
initially appears.

While many variations exist, most models still rely heavily on CLM
during pretraining.[^codesurvey] Structure-aware objectives are introduced
selectively, and often inconsistently across models.

Which makes the following question difficult to ignore:

**If better objectives exist, why do most models still default to
next-token prediction?**

**So Where Are These Gains Coming From?**

Across different approaches, three factors consistently influence
performance:

1.  **Data quality and complexity** - more realistic datasets improve
    reasoning ability

2.  **Instruction design** - clearer and more diverse instructions
    improve generalization

3.  **Training objectives** - structure-aware objectives improve
    understanding

But these factors are often explored independently.

Which leads to an open question:

**Are we optimizing each component separately, while missing how they
interact?**

**Final Thought**

Instruction tuning has clearly improved code-generating models.
Performance increases, benchmarks improve, and models become more
capable.

But the process still feels fragmented. Different datasets, different
objectives, different tuning strategies- all contributing in ways that
are not fully understood.

[^gpt1]: Radford, A., Narasimhan, K., Salimans, T., & Sutskever, I. (2018). *Improving Language Understanding by Generative Pre-Training*. OpenAI technical report.
[^bert]: Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2019). *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*. NAACL 2019. [arXiv:1810.04805](https://arxiv.org/abs/1810.04805)
[^t5]: Raffel, C., et al. (2020). *Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer*. JMLR, 21(140). [arXiv:1910.10683](https://arxiv.org/abs/1910.10683)
[^bart]: Lewis, M., et al. (2020). *BART: Denoising Sequence-to-Sequence Pre-training for Natural Language Generation, Translation, and Comprehension*. ACL 2020. [arXiv:1910.13461](https://arxiv.org/abs/1910.13461)
[^fim]: Bavarian, M., et al. (2022). *Efficient Training of Language Models to Fill in the Middle*. [arXiv:2207.14255](https://arxiv.org/abs/2207.14255)
[^unixcoder]: Guo, D., et al. (2022). *UniXcoder: Unified Cross-Modal Pre-training for Code Representation*. ACL 2022. (Uses contrastive learning for code.) [arXiv:2203.03850](https://arxiv.org/abs/2203.03850)
[^im]: Shi, Z., Yang, A. X., Wu, B., Aitchison, L., Yilmaz, E., & Lipani, A. (2024). *Instruction Tuning With Loss Over Instructions*. NeurIPS 2024. (Introduces Instruction Modelling; finds it helps most with long instructions and short outputs, or small datasets.) [arXiv:2405.14394](https://arxiv.org/abs/2405.14394)
[^flan]: Wei, J., et al. (2022). *Finetuned Language Models Are Zero-Shot Learners*. ICLR 2022. [arXiv:2109.01652](https://arxiv.org/abs/2109.01652)
[^aho]: Aho, A. V., Lam, M. S., Sethi, R., & Ullman, J. D. (2006). *Compilers: Principles, Techniques, and Tools* (2nd ed.). Addison-Wesley.
[^graphcodebert]: Guo, D., et al. (2021). *GraphCodeBERT: Pre-training Code Representations with Data Flow*. ICLR 2021. [arXiv:2009.08366](https://arxiv.org/abs/2009.08366)
[^codet5]: Wang, Y., Wang, W., Joty, S., & Hoi, S. C. H. (2021). *CodeT5: Identifier-aware Unified Pre-trained Encoder-Decoder Models for Code Understanding and Generation*. EMNLP 2021. [arXiv:2109.00859](https://arxiv.org/abs/2109.00859)
[^codesurvey]: Zhang, Z., et al. (2024). *Unifying the Perspectives of NLP and Software Engineering: A Survey on Language Models for Code*. TMLR. [arXiv:2311.07989](https://arxiv.org/abs/2311.07989)
