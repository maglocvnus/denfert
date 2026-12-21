document.addEventListener("DOMContentLoaded", () => {

    const words = document.querySelectorAll(".word");
    const panel = document.getElementById("word-info");

    // Human-readable Universal Dependencies values
    const featureNames = {
        Tense: "Tense",
        Mood: "Mood"
    };

    const featureValues = {
        Mood: {
            Sub: "Subjunctive",
            Cnd: "Conditional"
        },
        Tense: {
            Past: "Past",
            Pres: "Present",
            Fut: "Future",
            Imp: "Imperfect"
        }
    };

    // parse an MSD string into grammatical features
    function parseMorphology(msd) {
        if (!msd) return [];
        return msd.split("|").flatMap(feature => {
            const separator = feature.indexOf("=");
            if (separator === -1) return [];
            const key = feature.slice(0, separator).trim();
            const value = feature.slice(separator + 1).trim();
            if (!key || !value) return [];
            const label = featureNames[key] || key;
            const readableValue = featureValues[key]?.[value] || value;
            return [{ label, value: readableValue }];
        });
    }

    // create an entry in the information panel
    function addDetail(container, label, value) {
        const dt = document.createElement("dt");
        dt.textContent = label;
        const dd = document.createElement("dd");
        dd.textContent = value || "Not specified";
        container.append(dt, dd);
    }

    // handle word selection
    words.forEach(word => {
        word.addEventListener("click", () => {
            // remove previous selection
            document.querySelectorAll(".word.selected").forEach(w => w.classList.remove("selected"));
            // highlight selected word
            word.classList.add("selected");
            // read TEI annotations
            const text = word.textContent.trim();
            const lemma = word.dataset.lemma;
            const pos = word.dataset.pos;
            const msd = word.dataset.msd;
            // update information panel
            panel.replaceChildren();
            const heading = document.createElement("h2");
            heading.textContent = text;
            const details = document.createElement("dl");
            addDetail(details, "Lemma", lemma);
            addDetail(details, "Part of speech", pos);
            const features = parseMorphology(msd);
            features.forEach(feature => {
                addDetail(
                    details, feature.label, feature.value
                );
            });
            panel.append(heading, details);
        });
    });

    /* collapsible table of contents*/
    const toc = document.getElementById("toc");
    const tocToggle = document.getElementById("toc-toggle");
    const main = document.querySelector("main");
    tocToggle.addEventListener("click", () => {
        const collapsed = toc.classList.toggle("collapsed");
        main.classList.toggle("toc-collapsed", collapsed); // shrink or expand the grid column
        tocToggle.textContent = collapsed ? "≡" : "Hide"; // update the button
        tocToggle.setAttribute("aria-expanded", String(!collapsed));
    });
    tocToggle.setAttribute("aria-label", collapsed ? "Shoe tables of contents" : "Hide table of contents");




    /* current chapter tracking */
    const chapters = document.querySelectorAll(".chapter");
    const tocLinks = document.querySelectorAll("#toc a");
    const chapterObserver = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const chapterId = entry.target.id;
                tocLinks.forEach(link => {
                    const isCurrent = link.getAttribute("href") === "#" + chapterId;
                    link.classList.toggle("active", isCurrent);
                    if (isCurrent) {
                        link.setAttribute("aria-current", "location");
                        if (!toc.classList.contains("collapsed")) {
                            const linkTop = link.offsetTop;
                            const linkBottom = linkTop + link.offsetHeight;
                            if (linkTop < toc.scrollTop) {
                                toc.scrollTop = linkTop;
                            } else if (linkBottom > toc.scrollTop + toc.clientHeight) {
                                toc.scrollTop = linkBottom - toc.clientHeight;
                            }
                        }
                    } else {
                        link.removeAttribute("aria-current");
                    }
                });
            });
        },
        {
            rootMargin: "-10% 0px -70% 0px",
            threshold: 0
        }
    );
    chapters.forEach(chapter => {
        chapterObserver.observe(chapter);
    });

});


    