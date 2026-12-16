// Checks req.body against a Zod schema before the controller runs.
// On success req.body is replaced by the parsed result, which drops any
// field the schema doesn't list (so nothing extra reaches the database).
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join(".");
    return res.status(400).json({
      success: false,
      message: field ? `${field}: ${issue.message}` : issue.message,
    });
  }

  req.body = result.data;
  next();
};
