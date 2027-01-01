#!/bin/sh
set -eu
for name in all-MiniLM-L6-v2 bge-small-en-v1.5; do
  rev=751bff37182d3f1213fa05d7196b954e230abad9
  if [ "$name" = bge-small-en-v1.5 ]; then rev=ea104dacec62c0de699686887e3f920caeb4f3e3; fi
  dir="models/$name"
  mkdir -p "$dir/onnx"
  for file in tokenizer.json tokenizer_config.json config.json onnx/model_quantized.onnx; do
    curl -fsSL --retry 2 "https://huggingface.co/Xenova/$name/resolve/$rev/$file?download=true" -o "$dir/$file"
  done
done
