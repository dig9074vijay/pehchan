export const GET_USER_DETAILS_OPENAPI = {
  summary: 'Get user details',
  description: 'Returns user profile details for the given userId encoded in the id-token header',
  tags: ['Internal'],
  parameters: [
    {
      in: 'header',
      name: 'id-token',
      required: true,
      schema: { type: 'string' },
      description: 'Base64-encoded JSON payload containing `userId`. Example payload: `{"userId":"<uuid>"}`',
      example: 'eyJ1c2VySWQiOiAiYWJjLTEyMyJ9',
    },
  ] as any,
};
