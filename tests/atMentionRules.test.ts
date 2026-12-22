// PLAN §8 step 6 — @-mention rules: selection → prompt text

import { test, suite } from 'node:test';
import assert from 'node:assert/strict';
import { ruleSelectionPromptText } from '../void-src/src/vs/workbench/contrib/void/common/ruleMentionText.ts';

suite('@-mention rules — ruleSelectionPromptText', () => {
	test('formats rule body for SELECTIONS block', () => {
		const text = ruleSelectionPromptText('global-core', '### Rule: global-core\nAlways apply.');
		assert.match(text, /^### Rule: global-core/);
		assert.match(text, /Always apply\./);
	});
});