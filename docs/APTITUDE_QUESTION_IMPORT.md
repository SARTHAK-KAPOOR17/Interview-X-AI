# Aptitude question bank import

The built-in bank is a seed. To add authored items without editing the TypeScript question definitions, create a UTF-8 JSONL file with one question object per line and run:

```powershell
npm run import:aptitude-bank -- path/to/questions.jsonl
npm run import:aptitude-bank -- path/to/questions.jsonl --dry-run
npm run validate:aptitude-bank
npm run test:aptitude
```

Each JSON object must contain:

```json
{"id":"qa-new-topic-01","section":"quantitative","topic":"Number system","difficulty":"easy","prompt":"A complete question statement...","options":["A","B","C","D"],"answerIndex":0,"explanation":"Why the correct choice is correct...","solution":"A worked solution...","timeTargetSeconds":90,"packageBands":["0-10"]}
```

Supported sections are `quantitative`, `logical`, and `verbal`; topics must match `src/lib/aptitude/topics.ts`. IDs must be unique across the seed and import file. The importer refuses malformed questions, duplicate options, missing explanations/solutions, invalid answer indices, and unsupported package bands. Imported answer keys remain in the server-side module and are removed by public question serializers.

The importer replaces the generated import file with the supplied batch. Keep the complete desired imported bank in the input file when running it again.
