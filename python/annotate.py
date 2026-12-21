import stanza
#from stanza.utils.conll import CoNLL
#from pathlib import Path

stanza.download(
    "fr",
    processors="tokenize,mwt,pos,lemma"
    )

nlp = stanza.Pipeline(
    lang='fr',
    processors="tokenize,mwt,pos,lemma",
    use_gpu=False
)

#text = Path("../corpus/experiments/inputs/balzac.fr.txt").read_text(encoding="utf-8")

text = """
A l'époque où commence cette histoire, la presse de Stanhope et les
rouleaux à distribuer l'encre ne fonctionnaient pas encore dans les
petites imprimeries de provinces. Malgré la spécialité qui la met en
rapport avec la typographie parisienne, Angoulême se servait toujours
des presses en bois, auxquelles la langue est redevable du mot faire
gémir la presse, maintenant sans application. L'imprimerie arriérée y
employait encore des balles en cuir frottées d'encre, avec lesquelles
l'un des pressiers tamponnait les caractères. Le plateau mobile où se
place la _forme_ pleine de lettres sur laquelle s'applique la feuille
de papier était encore en pierre et justifiait son nom de _marbre_.
Les dévorantes presses mécaniques ont aujourd'hui si bien fait oublier
ce mécanisme, auquel nous devons, malgré ses imperfections, les beaux
livres des Elzevier, des Plantin, des Alde et des Didot, qu'il est
nécessaire de mentionner les vieux outils auxquels Jérôme-Nicolas
Séchard portait une superstitieuse affection; car ils jouent leur rôle
dans cette grande petite histoire.
"""

doc = nlp(text)

for i, sentence in enumerate(doc.sentences, 1):
    print(f"\nSentence {i}:")
    for token in sentence.tokens:
        print(token.text)

#Path("../corpus/experiments/outputs").mkdir(exist_ok=True)


#CoNLL.write_doc2conll(
#    doc,
#    "../corpus/experiments/outputs/balzac.fr.conllu"
#)

