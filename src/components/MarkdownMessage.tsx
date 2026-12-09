import React from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ThemePalette } from '../context/ThemeContext';
import { HorizontalSlideScrollView } from './HorizontalSlideBar';

interface MarkdownMessageProps {
  text: string;
  colors: ThemePalette;
  formatMath?: (raw: string) => string;
}

function renderInlineSegments(
  input: string,
  textColor: string,
  linkColor: string,
  codeBg: string,
  baseFontSize = 15,
  baseFontWeight: '400' | '600' | '700' | '800' = '400'
): React.ReactNode[] {
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;
  const segments = input.split(tokenRegex);

  return segments.map((seg, idx) => {
    if (!seg) return null;

    const linkMatch = seg.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      const [, label, url] = linkMatch;
      return (
        <Text
          key={idx}
          onPress={() => void Linking.openURL(url)}
          style={{
            color: linkColor,
            fontWeight: '700',
            fontSize: baseFontSize,
            textDecorationLine: 'underline',
          }}
        >
          {label}
        </Text>
      );
    }

    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <Text
          key={idx}
          style={{
            color: textColor,
            fontWeight: '700',
            fontSize: baseFontSize,
          }}
        >
          {seg.slice(2, -2)}
        </Text>
      );
    }

    if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
      return (
        <Text
          key={idx}
          style={{
            backgroundColor: codeBg,
            color: textColor,
            fontFamily: 'monospace',
            fontSize: Math.max(12.5, baseFontSize - 1.5),
          }}
        >
          {` ${seg.slice(1, -1)} `}
        </Text>
      );
    }

    return (
      <Text
        key={idx}
        style={{
          color: textColor,
          fontWeight: baseFontWeight,
          fontSize: baseFontSize,
        }}
      >
        {seg.replace(/\*/g, '')}
      </Text>
    );
  });
}

function splitLeadLabel(raw: string): { lead: string; rest: string } | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('http')) return null;
  if (trimmed.startsWith('**')) return null;

  const colonIdx = trimmed.indexOf(':');
  if (colonIdx <= 0 || colonIdx > 44) return null;

  const candidate = trimmed.slice(0, colonIdx).trim();
  if (candidate.includes('http')) return null;

  const rest = trimmed.slice(colonIdx + 1).trim();
  return { lead: `${candidate}:`, rest };
}

function isTableDivider(line: string): boolean {
  return /^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/.test(line);
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

/**
 * Renders assistant Markdown responses with ChatGPT-style typography:
 * bold headings/subheadings, aligned hanging-indent bullets/numbered lists,
 * inline code, fenced code blocks, tables, and clickable links.
 */
export function MarkdownMessage({
  text,
  colors,
  formatMath,
}: MarkdownMessageProps) {
  const stripped = text.replace(/\{\{UWO_PLATFORM:[^}]+\}\}/g, '').trim();
  const normalized = (formatMath ? formatMath(stripped) : stripped).replace(
    /\r\n/g,
    '\n'
  );

  const codeBlockBg = colors.isDark ? '#0F1322' : '#F1F5F9';
  const inlineCodeBg = colors.isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(109, 74, 255, 0.1)';
  const blocks = normalized.split(/(```[\s\S]*?```)/g);
  const renderedBlocks: React.ReactNode[] = [];

  blocks.forEach((block, blockIdx) => {
    if (!block) return;

    if (block.startsWith('```') && block.endsWith('```')) {
      const inner = block.slice(3, -3);
      const firstNewline = inner.indexOf('\n');
      const codeBody =
        firstNewline >= 0 ? inner.slice(firstNewline + 1).trimEnd() : inner.trim();

      renderedBlocks.push(
        <View
          key={`code-${blockIdx}`}
          style={[
            styles.codeBlock,
            {
              backgroundColor: codeBlockBg,
              borderColor: colors.borderLight,
            },
          ]}
        >
          <HorizontalSlideScrollView barStyle={{ marginTop: 6 }}>
            <Text style={[styles.codeText, { color: colors.textDark }]}>
              {codeBody}
            </Text>
          </HorizontalSlideScrollView>
        </View>
      );
      return;
    }

    const lines = block.split('\n');
    let i = 0;

    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        renderedBlocks.push(<View key={`sp-${blockIdx}-${i}`} style={styles.spacer} />);
        i += 1;
        continue;
      }

      if (/^[-*_]{3,}$/.test(trimmed)) {
        renderedBlocks.push(
          <View
            key={`hr-${blockIdx}-${i}`}
            style={[styles.divider, { backgroundColor: colors.borderLight }]}
          />
        );
        i += 1;
        continue;
      }

      // Markdown Table detection
      if (
        trimmed.startsWith('|') &&
        i + 1 < lines.length &&
        isTableDivider(lines[i + 1])
      ) {
        const headers = parseTableCells(trimmed);
        const rows: string[][] = [];
        let j = i + 2;
        while (j < lines.length && lines[j].trim().startsWith('|')) {
          rows.push(parseTableCells(lines[j]));
          j += 1;
        }

        renderedBlocks.push(
          <HorizontalSlideScrollView
            key={`tbl-${blockIdx}-${i}`}
            wrapperStyle={styles.tableScroll}
            barStyle={{ marginTop: 6 }}
          >
            <View
              style={[
                styles.tableBox,
                {
                  borderColor: colors.borderLight,
                  backgroundColor: colors.isDark
                    ? 'rgba(15, 19, 34, 0.55)'
                    : 'rgba(255, 255, 255, 0.65)',
                },
              ]}
            >
              <View
                style={[
                  styles.tableRow,
                  styles.tableHeaderRow,
                  {
                    borderBottomColor: colors.borderLight,
                    backgroundColor: colors.pillBg,
                  },
                ]}
              >
                {headers.map((cell, cIdx) => (
                  <View key={cIdx} style={styles.tableCell}>
                    <Text style={[styles.tableHeaderText, { color: colors.textDark }]}>
                      {cell.replace(/\*\*/g, '')}
                    </Text>
                  </View>
                ))}
              </View>
              {rows.map((row, rIdx) => (
                <View
                  key={rIdx}
                  style={[
                    styles.tableRow,
                    rIdx < rows.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.borderLight,
                    },
                  ]}
                >
                  {headers.map((_, cIdx) => (
                    <View key={cIdx} style={styles.tableCell}>
                      <Text style={[styles.tableCellText, { color: colors.textDark }]}>
                        {renderInlineSegments(
                          row[cIdx] || '',
                          colors.textDark,
                          colors.primaryText,
                          inlineCodeBg,
                          13.5,
                          '400'
                        )}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </HorizontalSlideScrollView>
        );
        i = j;
        continue;
      }

      // Markdown headings: #, ##, ###, ####
      const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const headingContent = headingMatch[2].replace(/^\*\*(.*)\*\*$/, '$1').trim();
        const fontSize = level === 1 ? 19.5 : level === 2 ? 17.5 : level === 3 ? 16 : 15;
        const fontWeight: '700' | '800' = level <= 2 ? '800' : '700';

        renderedBlocks.push(
          <Text
            key={`h-${blockIdx}-${i}`}
            style={[
              styles.headingText,
              {
                color: colors.textDark,
                fontSize,
                lineHeight: fontSize + 7,
                fontWeight,
                marginTop: level <= 2 ? 10 : 7,
              },
            ]}
          >
            {renderInlineSegments(
              headingContent,
              colors.textDark,
              colors.primaryText,
              inlineCodeBg,
              fontSize,
              fontWeight
            )}
          </Text>
        );
        i += 1;
        continue;
      }

      // Standalone bold line acting as subheading (e.g. **Key Highlights:**)
      if (/^\*\*[^*]+\*\*:?$/.test(trimmed) && trimmed.length < 90) {
        const cleanTitle = trimmed.replace(/\*\*/g, '');
        renderedBlocks.push(
          <Text
            key={`sh-${blockIdx}-${i}`}
            style={[
              styles.headingText,
              {
                color: colors.textDark,
                fontSize: 16,
                lineHeight: 23,
                fontWeight: '700',
                marginTop: 8,
              },
            ]}
          >
            {cleanTitle}
          </Text>
        );
        i += 1;
        continue;
      }

      // Bullet / nested sub-bullet line (-, *, •)
      const bulletMatch = rawLine.match(/^(\s*)([-*•])\s+(.+)$/);
      if (bulletMatch) {
        const leadingSpaces = bulletMatch[1].length;
        const itemBody = bulletMatch[3].trim();
        const isNested = leadingSpaces >= 2 && !/^step\s+\d+:/i.test(itemBody);
        const isStepSubheading = /^step\s+\d+:/i.test(itemBody);
        const leadParts = splitLeadLabel(itemBody);

        renderedBlocks.push(
          <View
            key={`b-${blockIdx}-${i}`}
            style={[
              styles.listRow,
              isNested ? styles.nestedListRow : styles.topListRow,
              isStepSubheading && styles.stepSubheadingRow,
            ]}
          >
            <Text
              style={[
                styles.bulletGlyph,
                {
                  color: isStepSubheading ? colors.primary : colors.textMuted,
                  fontWeight: isStepSubheading ? '800' : '700',
                },
              ]}
            >
              {isNested ? '◦' : '•'}
            </Text>
            <Text style={[styles.listText, { color: colors.textDark }]}>
              {isStepSubheading ? (
                <Text style={{ fontWeight: '700', color: colors.textDark }}>
                  {itemBody.replace(/\*\*/g, '')}
                </Text>
              ) : leadParts ? (
                <>
                  <Text style={{ fontWeight: '700', color: colors.textDark }}>
                    {leadParts.lead}
                  </Text>
                  {leadParts.rest ? (
                    <Text style={{ fontWeight: '400', color: colors.textDark }}>
                      {' '}
                      {renderInlineSegments(
                        leadParts.rest,
                        colors.textDark,
                        colors.primaryText,
                        inlineCodeBg,
                        15,
                        '400'
                      )}
                    </Text>
                  ) : null}
                </>
              ) : (
                renderInlineSegments(
                  itemBody,
                  colors.textDark,
                  colors.primaryText,
                  inlineCodeBg,
                  15,
                  '400'
                )
              )}
            </Text>
          </View>
        );
        i += 1;
        continue;
      }

      // Numbered list or numbered section heading (e.g. "1. Main Goal: ..." or "2. Key Steps:")
      const numMatch = rawLine.match(/^(\s*)(\d+)\.\s+(.+)$/);
      if (numMatch) {
        const numLabel = `${numMatch[2]}.`;
        const itemBody = numMatch[3].trim();
        const leadParts = splitLeadLabel(itemBody);
        const isPureHeading = Boolean(leadParts && !leadParts.rest);

        if (isPureHeading) {
          renderedBlocks.push(
            <Text
              key={`nh-${blockIdx}-${i}`}
              style={[
                styles.headingText,
                {
                  color: colors.textDark,
                  fontSize: 16.5,
                  lineHeight: 24,
                  fontWeight: '700',
                  marginTop: 10,
                },
              ]}
            >
              {`${numLabel} ${leadParts!.lead.replace(/:$/, '')}`}
            </Text>
          );
        } else {
          renderedBlocks.push(
            <View key={`n-${blockIdx}-${i}`} style={[styles.listRow, styles.numberedRow]}>
              <Text style={[styles.numberGlyph, { color: colors.textDark }]}>
                {numLabel}
              </Text>
              <Text style={[styles.listText, { color: colors.textDark }]}>
                {leadParts ? (
                  <>
                    <Text style={{ fontWeight: '700', color: colors.textDark }}>
                      {leadParts.lead}
                    </Text>
                    <Text style={{ fontWeight: '400', color: colors.textDark }}>
                      {' '}
                      {renderInlineSegments(
                        leadParts.rest,
                        colors.textDark,
                        colors.primaryText,
                        inlineCodeBg,
                        15,
                        '400'
                      )}
                    </Text>
                  </>
                ) : (
                  renderInlineSegments(
                    itemBody,
                    colors.textDark,
                    colors.primaryText,
                    inlineCodeBg,
                    15,
                    '400'
                  )
                )}
              </Text>
            </View>
          );
        }
        i += 1;
        continue;
      }

      // Standard paragraph line
      renderedBlocks.push(
        <Text
          key={`p-${blockIdx}-${i}`}
          style={[styles.paragraphText, { color: colors.textDark }]}
        >
          {renderInlineSegments(
            trimmed,
            colors.textDark,
            colors.primaryText,
            inlineCodeBg,
            15,
            '400'
          )}
        </Text>
      );
      i += 1;
    }
  });

  return <View style={styles.container}>{renderedBlocks}</View>;
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 4,
  },
  spacer: {
    height: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 8,
    width: '100%',
  },
  headingText: {
    marginBottom: 3,
  },
  paragraphText: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    paddingRight: 4,
  },
  topListRow: {
    paddingLeft: 4,
    gap: 8,
  },
  nestedListRow: {
    paddingLeft: 22,
    gap: 8,
  },
  stepSubheadingRow: {
    marginTop: 6,
    marginBottom: 1,
    paddingLeft: 4,
  },
  numberedRow: {
    paddingLeft: 2,
    marginTop: 4,
    gap: 6,
  },
  bulletGlyph: {
    fontSize: 15,
    lineHeight: 23,
    width: 12,
    textAlign: 'center',
  },
  numberGlyph: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '700',
    minWidth: 22,
  },
  listText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
  },
  codeBlock: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginVertical: 6,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 13,
    lineHeight: 19,
  },
  tableScroll: {
    marginVertical: 6,
  },
  tableBox: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableHeaderRow: {
    borderBottomWidth: 1,
  },
  tableCell: {
    minWidth: 120,
    maxWidth: 220,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tableHeaderText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  tableCellText: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '400',
  },
});

