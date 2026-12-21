import stanza
import pandas as pd

stanza.download('en')

nlp = stanza.Pipeline('en', processors='tokenize,pos,lemma,ner', use_gpu=True)

df = pd.read_csv("IMDB Dataset.csv.zip")

