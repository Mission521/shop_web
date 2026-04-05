const defaultSensitiveWords = ["违禁", "仿真枪", "涉黄", "外挂"];

export const detectSensitiveWords = (input: string, dictionary = defaultSensitiveWords) => {
  const hits = dictionary.filter((word) => input.includes(word));
  return {
    isBlocked: hits.length > 0,
    hits
  };
};
