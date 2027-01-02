// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Quiz, makeQuestions } from '../Quiz';
import { seededRand } from '../rng';
import { defaultSave } from '../storage';

vi.mock('../audio', () => ({
  audio: {
    unlock: vi.fn(), match: vi.fn(), fail: vi.fn(), win: vi.fn(), select: vi.fn(), lose: vi.fn(),
  },
}));

function DailyQuizHarness() {
  const [profile, setProfile] = useState(() => {
    const s = defaultSave();
    s.settings.lang = 'zh';
    return s;
  });
  return <Quiz
    profile={profile}
    onProfile={(update) => setProfile((current) => update(current))}
    onBack={() => undefined}
    dailyKey="2026-12-09"
    dailySeed={9132604}
  />;
}

async function startDaily(container: HTMLElement) {
  fireEvent.click(screen.getByRole('button', { name: '开始今日指认' }));
  await waitFor(() => expect(container.querySelectorAll('.quiz-opt')).toHaveLength(4));
}

async function answerAndFindNext(container: HTMLElement) {
  const firstOption = container.querySelector<HTMLButtonElement>('.quiz-opt');
  expect(firstOption).not.toBeNull();
  fireEvent.click(firstOption!);
  const next = await screen.findByRole('button', { name: '下一题 →' });
  return next;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('每日指认实际交互回归', () => {
  it('答对后立即提供可点击的「下一题」，不会要求玩家等待自动跳题', async () => {
    const { container } = render(<DailyQuizHarness />);
    await startDaily(container);

    const firstOption = container.querySelector<HTMLButtonElement>('.quiz-opt');
    expect(firstOption).not.toBeNull();
    fireEvent.click(firstOption!);
    const correctButton = container.querySelector<HTMLButtonElement>('.quiz-opt.correct');
    expect(correctButton).not.toBeNull();
    if (correctButton !== firstOption) fireEvent.click(correctButton!);

    const next = await screen.findByRole('button', { name: '下一题 →' });
    fireEvent.click(next);
    await waitFor(() => expect(screen.getByText('2')).toBeTruthy());
    expect(screen.getByText(/\/5/)).toBeTruthy();
    expect(container.querySelector('.quiz-next-row')).toBeNull();
    expect(container.querySelectorAll('.quiz-opt')).toHaveLength(4);
  });

  it('自动跳题仍然工作；答题反馈阶段选项锁定，避免一次输入重复计分', async () => {
    const { container } = render(<DailyQuizHarness />);
    await startDaily(container);
    const first = container.querySelector<HTMLButtonElement>('.quiz-opt')!;
    fireEvent.click(first);
    expect(Array.from(container.querySelectorAll<HTMLButtonElement>('.quiz-opt')).every((b) => b.disabled)).toBe(true);
    await waitFor(() => expect(screen.getByText('2')).toBeTruthy(), { timeout: 2200 });
    expect(container.querySelector('.quiz-next-row')).toBeNull();
    expect(container.querySelectorAll('.quiz-opt').length).toBe(4);
  });

  it('手动推进先清除自动推进定时器，不会跳过额外一道题', async () => {
    const { container } = render(<DailyQuizHarness />);
    await startDaily(container);
    const next = await answerAndFindNext(container);
    fireEvent.click(next);
    await waitFor(() => expect(screen.getByText('2')).toBeTruthy());
    await new Promise((resolve) => window.setTimeout(resolve, 1750));
    expect(screen.getByText('2')).toBeTruthy();
    expect(container.querySelectorAll('.quiz-opt')).toHaveLength(4);
  });

  it('切到后台时暂停指认并在返回后恢复', async () => {
    const { container } = render(<DailyQuizHarness />);
    await startDaily(container);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByRole('status').textContent).toContain('已暂停');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    fireEvent(document, new Event('visibilitychange'));
    expect(container.querySelector('.pause-banner')).toBeNull();
    expect(container.querySelectorAll('.quiz-opt')).toHaveLength(4);
  });

  it('连续手动推进四次后恰好到第五题；最后一题显示「查看结果」而非悬空下一题', async () => {
    const expected = makeQuestions(5, seededRand(9132604), 'classic');
    const { container } = render(<DailyQuizHarness />);
    await startDaily(container);
    for (let question = 1; question <= 4; question++) {
      const options = [...container.querySelectorAll<HTMLButtonElement>('.quiz-opt')];
      const answerBtn = options.find((btn) => btn.textContent?.includes(expected[question - 1].answer)) ?? options[0];
      expect(answerBtn).toBeTruthy();
      fireEvent.click(answerBtn);
      const next = await screen.findByRole('button', { name: '下一题 →' });
      fireEvent.click(next);
      await waitFor(() => expect(screen.getByText(String(question + 1))).toBeTruthy());
    }
    const lastOptions = [...container.querySelectorAll<HTMLButtonElement>('.quiz-opt')];
    const lastAnswer = lastOptions.find((btn) => btn.textContent?.includes(expected[4].answer)) ?? lastOptions[0];
    fireEvent.click(lastAnswer);
    expect(await screen.findByRole('button', { name: '查看结果' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '查看结果' }));
    expect(await screen.findByText(/档案清晰|仍有疑点|迷失在红房间/)).toBeTruthy();
  });

  it('键盘快捷键：W 切孤注一掷、E 排查错项、1-4 答题并展示得分拆解、Enter 立即下一题', async () => {
    const expected = makeQuestions(5, seededRand(9132604), 'classic');
    const { container } = render(<DailyQuizHarness />);
    await startDaily(container);

    // W toggles wager on
    fireEvent.keyDown(window, { key: 'w' });
    expect(container.querySelector('.wager-btn.on')).not.toBeNull();

    // E eliminates 1 wrong option
    fireEvent.keyDown(window, { key: 'e' });
    await waitFor(() => expect(container.querySelectorAll('.quiz-opt.eliminated')).toHaveLength(1));

    // Press the number key for the correct answer
    const options = [...container.querySelectorAll<HTMLButtonElement>('.quiz-opt')];
    const correctIdx = options.findIndex((btn) => btn.textContent?.includes(expected[0].answer));
    expect(correctIdx).toBeGreaterThanOrEqual(0);
    fireEvent.keyDown(window, { key: String(correctIdx + 1) });

    // Gain pill shows ×2 breakdown
    await waitFor(() => expect(container.querySelector('.quiz-gain-pill')?.textContent).toContain('×2'));

    // Enter advances immediately to Q2
    fireEvent.keyDown(window, { key: 'Enter' });
    await waitFor(() => expect(screen.getByText('2')).toBeTruthy());
    expect(container.querySelector('.quiz-next-row')).toBeNull();
  });
});
