export const PLATFORM_LABEL = {
  openai: 'OpenAI',
  azure_openai: 'Azure OpenAI',
  bedrock_agents: 'Bedrock Agents',
  bedrock_agentcore: 'AgentCore',
  copilot_studio: 'Copilot Studio',
  langgraph: 'LangGraph',
  n8n: 'n8n',
  manual_csv: 'Manual CSV',
  other: 'Other',
};

export const CATEGORY_LABEL = {
  data_governance: 'Data governance',
  model_lifecycle: 'Model lifecycle',
  human_oversight: 'Human oversight',
  security: 'Security',
  incident_response: 'Incident response',
};

export const CATEGORY_TONE = {
  data_governance: 'info',
  model_lifecycle: 'accent',
  human_oversight: 'warning',
  security: 'neutral',
  incident_response: 'critical',
};

export const POLICY_STATUS_LABEL = {
  draft: 'Draft',
  in_review: 'In review',
  approved: 'Approved',
  delivered: 'Delivered',
};

export const QUESTION_STATUS_LABEL = {
  answered: 'Answered',
  needs_evidence: 'Needs evidence',
  needs_input: 'Needs input',
  unmatched: 'Unmatched',
};