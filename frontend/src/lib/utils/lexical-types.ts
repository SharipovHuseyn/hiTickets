export interface LexicalEditorState {
	root: {
		type: string;
		children: Array<{
			type: string;
			version: number;
			[key: string]: unknown;
		}>;
		direction: 'ltr' | 'rtl' | null;
		format: 'left' | 'start' | 'center' | 'right' | 'end' | 'justify' | '';
		indent: number;
		version: number;
	};
	[key: string]: unknown;
}

export interface LexicalBlock {
	content?: LexicalEditorState | null;
}
