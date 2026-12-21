<?xml version="1.0" encoding="UTF-8"?>

<xsl:stylesheet version="1.0" 
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform" 
    xmlns:tei="http://www.tei-c.org/ns/1.0" 
    exclude-result-prefixes="tei">

    <xsl:output method="html" encoding="UTF-8" indent="yes"/>

    <!-- Main HTML document -->

    <xsl:template match="/">
        <html>
            <head>
                <meta charset="UTF-8"/>
                <meta name="viewport" content="width=device-width, initial-scale=1"/>
                <title>
                    <xsl-value-of select="(//tei:titleStmt/tei:title)[1]"/>
                </title>
                <link rel="stylesheet" href="../style.css"/>
            </head>
            <body>
                <a href="../index.html" class="back-link">⬅️ All novels</a>
                <main>
                    <h1>
                        <xsl:value-of select="//tei:titleStmt/tei:title[1]"/>
                    </h1>
                    <!-- table of contents -->
                    <nav id="toc" aria-label="Table of contents">
                        <div class="toc-header">
                            <h2>Contents</h2>
                            <button id="toc-toggle" type="button" aria-expanded="true" aria-controls="toc-list">Hide</button>
                        </div>
                        <ol id="toc-list">
                            <xsl:for-each select="//tei:body//tei:div[@type='chapter']">
                                <li>
                                    <a href="#{generate-id()}">
                                        <xsl:choose>
                                            <xsl:when test="tei:head">
                                                <xsl:value-of select="normalize-space(tei:head[1])"/>
                                            </xsl:when>
                                            <xsl:when test="@n">
                                                <xsl:text>Chapter </xsl:text>
                                                <xsl:value-of select="@n"/>
                                            </xsl:when>
                                            <xsl:otherwise>
                                                <xsl:text>Chapter </xsl:text>
                                                <xsl:value-of select="count(preceding::tei:div[@type='chapter'])+1"/>
                                            </xsl:otherwise>
                                        </xsl:choose>
                                    </a>
                                </li>
                            </xsl:for-each>
                        </ol>
                    </nav>
                    <!-- novel text -->
                    <div id="reader">
                        <xsl:apply-templates select="//tei:text/tei:body"/>
                    </div>
                    <!-- linguistic information -->
                    <aside id="word-info">
                        <h2>Word information</h2>
                        <p>Click a word to see its annotations.</p>
                    </aside>
                </main>
                <script src="../script.js"></script>
            </body>
        </html>
    </xsl:template>

    <!-- body -->
    <xsl:template match="tei:body">
        <xsl:apply-templates/>
    </xsl:template>

    <!-- chapters -->

    <xsl:template match="tei:div[@type='chapter']">
        <section class="chapter" id="{generate-id()}">
            <xsl:apply-templates/>
        </section>
    </xsl:template>

    <!-- other divisions -->
    <xsl:template match="tei:div">
        <section class="division">
            <xsl:apply-templates/>
        </section>
    </xsl:template>

    <!-- headings -->
    <xsl:template match="tei:head">
        <h2>
            <xsl:apply-templates/>
        </h2>
    </xsl:template>

    <!-- paragraphs -->
    <xsl:template match="tei:p">
        <p>
            <xsl:apply-templates/>
        </p>
    </xsl:template>

    <!-- sentences -->
    <xsl:template match="tei:s">
        <span class="sentence">
            <xsl:apply-templates/>
        </span>
    </xsl:template>

    <xsl:template match="tei:note">
        <xsl:text></xsl:text>
    </xsl:template>

    <!-- annotated words -->
    <xsl:template match="tei:w">
        <span class="word" data-lemma="{@lemma}" data-pos="{@pos}" data-msd="{@msd}">
            <xsl:apply-templates/>
        </span>
        <xsl:text> </xsl:text>
    </xsl:template>

    <!-- punctuation -->
    <xsl:template match="tei:pc">
        <span class="punctuation">
            <xsl:apply-templates/>
        </span>
    </xsl:template>

</xsl:stylesheet>