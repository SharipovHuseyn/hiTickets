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

export async function lexicalBlockToHtml(block: LexicalBlock | null | undefined): Promise<string> {
	if (!block?.content) {
		return '';
	}

	try {
		const lexicalConverter = await getLexicalConverter();
		const result = lexicalConverter.convert({ editorState: block.content as LexicalEditorState });
		return result.html;
	} catch (conversionError) {
		console.error('[LEXICAL_CONVERTER] Failed to convert lexical content to HTML:', conversionError);
		return '';
	}
}
