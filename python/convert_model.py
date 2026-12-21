import torch
from pathlib import Path

source = Path.home() / (
    "Library/Caches/stanza/1.15.0/resources/"
    "fr/pos/combined_charlm.pt"
)

destination = Path.home() / (
    "Projects/denfert/python/pos_converted.pt"
)

#backup = model.with_suffix(".pt.backup")

# Preserve the original
#import shutil
#shutil.copy2(model, backup)

#Load legacy checkpoint
checkpoint = torch.load(
    source,
    map_location="cpu",
    weights_only=False
)

#Save using modern ZIP serialization
torch.save(
    checkpoint,
    destination,
    _use_new_zipfile_serialization=True
)

print("Converted model saved to:", destination)
#print("Backup:", backup)
