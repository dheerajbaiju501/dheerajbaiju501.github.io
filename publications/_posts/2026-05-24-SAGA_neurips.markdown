---
title:  "Beyond Scalar Distances: Semantic Attribute Gradients from Frozen MLLMs for Visual Embeddings"
date:   2026-05-24 22:21:59 +00:00
image: /publications/images/SAGA-neurips-fig.png
authors: "Shubhang Bhatnagar*, <strong>Dheeraj Baiju*</strong>, Narendra Ahuja."
venue: "NeurIPS"
arxiv: "https://arxiv.org/pdf/2606.15134"
project: "https://shubhangb97.github.io/saga/"
key: saga
feature: SAGA
topic: Visual embeddings
takeaway: "Two images can share a label and still differ in important ways. We use a multimodal model to teach an image encoder which details matter. Once training is complete, the encoder can search for similar images on its own."
bib: |
  @inproceedings{bhatnagar2026saga,
    title = {{Beyond Scalar Distances: Semantic Attribute Gradients from Frozen MLLMs for Visual Embeddings}},
    author = {Shubhang Bhatnagar and Dheeraj Baiju and Narendra Ahuja},
    booktitle = {NeurIPS},
    year = {2026},
    url = {https://arxiv.org/pdf/2606.15134}
  }
---
Vision encoders for retrieval are typically trained with class-label supervision: each
training pair reduces to a scalar that uniformly pushes the embedding apart or pulls
it together, as if every visual attribute either differed or matched. A multimodal
large language model (MLLM), shown the same pair, can articulate those attributes
and use them to predict whether the images share a class. We propose SAGA, a
framework that turns this language-grounded, attribute-aware perception into a
training signal for the encoder itself. Specifically, we use Group Relative Policy
Optimization (GRPO) to reward the MLLM for correct predictions on the vision
encoder’s tokens. Since correct predictions require those tokens to expose the
specific attributes that differ or match between the pair, the gradient pushes the
encoder to encode them, replacing the uniform pair-level scalar with attributeresolved supervision. An auxiliary attention-distillation loss anchors the encoder’s
embedding to tokens the MLLM attended to, and a standard metric-learning loss
shapes the embedding geometry for nearest-neighbour retrieval. The MLLM is
frozen throughout and discarded at inference, matching the deployment cost of a
metric-learning baseline. SAGA improves Recall@1 by 3 to 6 points over stateof-the-art baselines on CUB-200-2011, Cars-196, FGVC-Aircraft, and iNaturalist
Aves on zero-shot image retrieval.



