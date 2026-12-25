/** Galileo's SourcedText wrapper supplying Galileo's SOURCES list to the shared component in src/story/. */
import { SourcedText as SharedSourcedText } from '../../../../story/SourcedText';
import type { Paragraph } from '../../../../story/types';
import { SOURCES } from '../../content/sources';

/** Shows Galileo paragraphs with numbered links to Galileo's verified sources. */
export function SourcedText({ paragraphs }: { paragraphs: readonly Paragraph[] }) {
  return <SharedSourcedText paragraphs={paragraphs} sources={SOURCES} />;
}
