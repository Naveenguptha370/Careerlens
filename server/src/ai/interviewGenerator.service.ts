import { z } from 'zod';
import { AI_DISCLAIMER_INTERVIEW, callStructuredOpenAI, fenceUntrustedText } from './openaiClient.js';

const questionsSchema = z.object({
  questions: z.array(
    z.object({
      category: z.enum(['TECHNICAL', 'BEHAVIORAL', 'HR', 'SCENARIO', 'PROBLEM_SOLVING']),
      difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
      question: z.string(),
      sampleGuidance: z.string(),
    })
  ).min(1).max(15),
});

const feedbackSchema = z.object({
  feedback: z.string(),
  strengths: z.array(z.string()).max(6),
  improvements: z.array(z.string()).max(6),
  clarityScore: z.number().int().min(0).max(100),
});

export async function generateInterviewQuestions(params: {
  role: string;
  company?: string;
  type: string;
  resumeText?: string;
  jobDescription?: string;
  count?: number;
}) {
  const count = Math.min(10, Math.max(3, params.count ?? 6));
  const aiResponse = await callStructuredOpenAI({
    systemPrompt: `You are CareerLens Interview Coach. Generate ${count} realistic interview questions across relevant categories (TECHNICAL, BEHAVIORAL, HR, SCENARIO, PROBLEM_SOLVING). Return JSON { questions: [{ category, difficulty: EASY|MEDIUM|HARD, question, sampleGuidance }] }.`,
    userPrompt: `Target Role: ${params.role}${params.company ? ` at ${params.company}` : ''}\nInterview Focus: ${params.type}\n${params.resumeText ? fenceUntrustedText('RESUME', params.resumeText, 6000) : ''}\n${params.jobDescription ? fenceUntrustedText('JOB_DESCRIPTION', params.jobDescription, 6000) : ''}`,
    validate: (json) => questionsSchema.parse(json),
  });

  if (aiResponse) {
    return { questions: aiResponse.result.questions, isDemoMode: false };
  }

  const role = params.role || 'Software Engineer';
  const fallback = [
    {
      category: 'TECHNICAL' as const,
      difficulty: 'MEDIUM' as const,
      question: `Walk through the architecture of a recent project most relevant to this ${role} position. What key trade-offs did you make?`,
      sampleGuidance: 'Explain requirements, components, data flow, bottlenecks, and measurable outcomes.',
    },
    {
      category: 'PROBLEM_SOLVING' as const,
      difficulty: 'MEDIUM' as const,
      question: `Imagine a critical API endpoint in production suddenly experiences 5x higher latency. How would you diagnose and mitigate it?`,
      sampleGuidance: 'Mention observability metrics, database query plans, caching, rollback/rate limiting, and post-mortem follow-up.',
    },
    {
      category: 'BEHAVIORAL' as const,
      difficulty: 'MEDIUM' as const,
      question: `Tell me about a time you disagreed with a technical decision on your team. How did you handle it?`,
      sampleGuidance: 'Use STAR format (Situation, Task, Action, Result) emphasizing data-driven discussion and collaboration.',
    },
    {
      category: 'SCENARIO' as const,
      difficulty: 'HARD' as const,
      question: `If you joined as ${role} with an ambitious launch deadline and incomplete specifications, how would you prioritize work?`,
      sampleGuidance: 'Focus on clarifying acceptance criteria with stakeholders, shipping an MVP slice, and managing risk.',
    },
    {
      category: 'HR' as const,
      difficulty: 'EASY' as const,
      question: `What excites you about this ${role} opportunity${params.company ? ` at ${params.company}` : ''}, and where do you want to grow next?`,
      sampleGuidance: 'Connect your genuine strengths and career goals directly to the role and team mission.',
    },
    {
      category: 'TECHNICAL' as const,
      difficulty: 'EASY' as const,
      question: `How do you approach writing maintainable tests for a new feature before merging a pull request?`,
      sampleGuidance: 'Cover unit vs integration vs E2E balance, edge cases, deterministic test data, and CI checks.',
    },
  ].slice(0, count);

  return { questions: fallback, isDemoMode: true };
}

export async function reviewInterviewAnswer(params: { question: string; category: string; answerText: string }) {
  const aiResponse = await callStructuredOpenAI({
    systemPrompt: `You are CareerLens Interview Coach. Evaluate the candidate's practice answer constructively. Return JSON { feedback, strengths, improvements, clarityScore (0-100) }. Include reasoning and note this is practice feedback, not an objective hiring assessment.`,
    userPrompt: `Category: ${params.category}\nQuestion: ${params.question}\n${fenceUntrustedText('ANSWER', params.answerText, 4000)}`,
    validate: (json) => feedbackSchema.parse(json),
  });

  if (aiResponse) {
    return {
      ...aiResponse.result,
      feedback: `${aiResponse.result.feedback}\n\n${AI_DISCLAIMER_INTERVIEW}`,
      isDemoMode: false,
      tokensUsed: aiResponse.tokensUsed,
      estimatedCostUsd: aiResponse.estimatedCostUsd,
    };
  }

  const words = params.answerText.trim().split(/\s+/).filter(Boolean).length;
  const clarityScore = Math.min(92, Math.max(40, 48 + Math.min(32, Math.round(words * 0.45)) + (/\d/.test(params.answerText) ? 10 : 0)));

  return {
    feedback: `Your response contains ${words} words and addresses the ${params.category.toLowerCase()} prompt. To make it stronger, structure the response with clear context, specific actions you personally took, and the concrete outcome. (Deterministic demo mode.) ${AI_DISCLAIMER_INTERVIEW}`,
    strengths: words >= 40 ? ['Provided sufficient detail to illustrate your approach.'] : ['Concise starting answer submitted.'],
    improvements: [
      'Include a concrete result or measurable impact where possible.',
      'Explicitly separate your individual contribution from the wider team effort.',
    ],
    clarityScore,
    isDemoMode: true,
    tokensUsed: 0,
    estimatedCostUsd: 0,
  };
}
