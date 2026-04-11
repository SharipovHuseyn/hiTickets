import type { LexicalBlock, LexicalEditorState } from '$lib/utils/lexical-types';

type LexicalConverterModule = {
	lexicalConverter: {
		convert(input: { editorState: LexicalEditorState }): { html: string };
	};
};

let lexicalConverterCache: LexicalConverterModule['lexicalConverter'] | null = null;

async function getLexicalConverter(): Promise<LexicalConverterModule['lexicalConverter']> {
	if (lexicalConverterCache) {
		return lexicalConverterCache;
	}
	const moduleName = 'lexical-html-converter';
	/* @vite-ignore */
	const module = (await import(moduleName)) as LexicalConverterModule;
	lexicalConverterCache = module.lexicalConverter;

	return lexicalConverterCache;
}

export async function lexicalBlockToHtml(
	block: LexicalBlock | LexicalEditorState | null | undefined
): Promise<string> {
	if (!block) {
		return '';
	}
	try {
		const lexicalConverter = await getLexicalConverter();
		const lexData = block.content
			? (block.content as LexicalEditorState)
			: (block as LexicalEditorState);
		const result = lexicalConverter.convert({ editorState: lexData });
		return result.html;
	} catch (conversionError) {
		console.error(
			'[LEXICAL_CONVERTER] Failed to convert lexical content to HTML:',
			conversionError
		);
		return '';
	}
}
