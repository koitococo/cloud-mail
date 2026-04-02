import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settingConst } from '../src/const/entity-const';
import { t } from '../src/i18n/i18n';
import settingService from '../src/service/setting-service';

const { update } = vi.hoisted(() => ({ update: vi.fn() }));

vi.mock('../src/entity/orm', () => ({
	default: () => ({ update }),
}));

describe('settingService.set ruleEmail validation', () => {
	beforeEach(() => {
		update.mockClear();
		update.mockReturnValue({ set: () => ({ returning: () => ({ get: async () => ({}) }) }) });
		vi.spyOn(settingService, 'query').mockResolvedValue({
			resendTokens: {},
			ruleType: settingConst.ruleType.ALL,
		});
		vi.spyOn(settingService, 'refresh').mockResolvedValue();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	async function expectInvalidRule(params) {
		await expect(settingService.set({}, params)).rejects.toMatchObject({
			name: 'BizError', code: 400, message: t('invalidRuleEmail'),
		});
		expect(update).not.toHaveBeenCalled();
	}

	it('allows an inactive malformed regex outside RULE mode', async () => {
		await settingService.set({}, { ruleType: settingConst.ruleType.ALL, ruleEmail: '[' });
		expect(update).toHaveBeenCalledOnce();
	});

	it('validates a new regex when the stored mode is RULE and params omit ruleType', async () => {
		settingService.query.mockResolvedValue({
			resendTokens: {}, ruleType: settingConst.ruleType.RULE, ruleEmail: 'old',
		});
		await expectInvalidRule({ ruleEmail: '[' });
		await settingService.set({}, { ruleEmail: '^user@example\\.com$' });
		expect(update).toHaveBeenCalledOnce();
	});

	it('rejects explicit non-string ruleEmail even outside RULE mode', async () => {
		await expectInvalidRule({ ruleEmail: ['^user@example\\.com$'] });
	});

	it('rejects a persisted invalid regex when switching to RULE', async () => {
		settingService.query.mockResolvedValueOnce({
			resendTokens: {}, ruleType: settingConst.ruleType.ALL, ruleEmail: '[',
		});
		await expectInvalidRule({ ruleType: settingConst.ruleType.RULE });
	});
});
