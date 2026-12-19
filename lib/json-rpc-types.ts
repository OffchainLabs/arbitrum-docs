/**
 * Result rows, an example result and the Go definition of one JSON-RPC method of the OpenAPI
 * document, without the JSON-RPC envelope. Row types are labels in TypeScript notation, a neutral way to write a JSON
 * shape. Maps only the JSON Schema keywords the result schemas use and throws on any other, so a
 * new keyword fails the generator instead of shipping a wrong label.
 */
type Json = Record<string, any>;

export interface ResultRow {
  name: string;
  type: string;
  required: boolean;
  description: string;
  pattern?: string;
}

/** One position of the request `params`, with the fields of an object param. */
export interface ParamRow {
  name: string;
  type: string;
  required: boolean;
  description: string;
  default?: unknown;
  fields: ResultRow[];
}

export interface MethodTypes {
  go: string;
  params: ParamRow[];
  result: ResultRow[];
  example: unknown;
  /** Whether the params or the result hold an integer, a uint64 sent as a JSON number. */
  integers: boolean;
}

const KEYWORDS = new Set([
  ...['$ref', 'title', 'description', 'examples', 'default', 'pattern', 'minimum'],
  ...['type', 'const', 'enum', 'oneOf'],
  'items',
  ...['properties', 'required', 'additionalProperties'],
]);

function literal(value: unknown): string {
  return typeof value === 'string' ? `'${value}'` : JSON.stringify(value);
}

function propertyKey(key: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : `'${key}'`;
}

class TypeMapper {
  private readonly doc: Json;
  private readonly method: string;

  constructor(doc: Json, method: string) {
    this.doc = doc;
    this.method = method;
  }

  target(ref: string): { name: string; node: Json } {
    const key = ref.split('/').at(-1) ?? '';
    const node = this.doc.components?.schemas?.[key] as Json | undefined;
    if (!node) throw new Error(`${this.method}: unresolved $ref ${ref}`);
    return { name: (node.title as string | undefined) ?? key, node };
  }

  resolve(node: Json): Json {
    return node.$ref ? this.resolve(this.target(node.$ref as string).node) : node;
  }

  label(node: Json, indent = ''): string {
    for (const key of Object.keys(node)) {
      if (!KEYWORDS.has(key)) throw new Error(`${this.method}: cannot type the keyword ${key}`);
    }
    if (node.$ref) return this.target(node.$ref as string).name;
    if ('const' in node) return literal(node.const);
    if (node.enum) return (node.enum as unknown[]).map(literal).join(' | ');
    if (node.oneOf) return (node.oneOf as Json[]).map((n) => this.label(n, indent)).join(' | ');
    if (node.type === 'array') return this.array(node, indent);
    if (node.type === 'object') return this.object(node, indent);
    const primitive = { string: 'string', integer: 'number', null: 'null', boolean: 'boolean' };
    const type = primitive[node.type as keyof typeof primitive];
    if (!type) throw new Error(`${this.method}: cannot type ${JSON.stringify(node)}`);
    return type;
  }

  /** A value of the schema: the first `examples` entry, else a placeholder of the right shape. */
  example(node: Json): unknown {
    const examples = node.examples as unknown[] | undefined;
    if (examples && examples.length > 0) return examples[0];
    if (node.$ref) return this.example(this.target(node.$ref as string).node);
    if ('const' in node) return node.const;
    if (node.enum) return (node.enum as unknown[])[0];
    if (node.oneOf) {
      const variant = (node.oneOf as Json[]).find((n) => this.resolve(n).type !== 'null');
      return variant ? this.example(variant) : null;
    }
    if (node.type === 'array') return [this.example(node.items as Json)];
    if (node.type === 'object') return this.objectExample(node);
    if (node.type === 'string') return node.pattern ? this.hex(node.pattern as string) : 'string';
    const values = { integer: (node.minimum as number | undefined) ?? 0, boolean: false };
    if (node.type in values) return values[node.type as keyof typeof values];
    if (node.type === 'null') return null;
    throw new Error(`${this.method}: cannot make an example of ${JSON.stringify(node)}`);
  }

  private objectExample(node: Json): Json {
    const properties = Object.entries((node.properties ?? {}) as Record<string, Json>);
    if (properties.length > 0) {
      return Object.fromEntries(properties.map(([key, value]) => [key, this.example(value)]));
    }
    const values = node.additionalProperties as Json | undefined;
    return values ? { key: this.example(values) } : {};
  }

  private hex(pattern: string): string {
    const match = /^\^0x\[0-9a-fA-F\](?:\{(\d+)\}|[*+])\$$/.exec(pattern);
    if (!match) throw new Error(`${this.method}: cannot fill the pattern ${pattern}`);
    return `0x${'0'.repeat(match[1] ? Number(match[1]) : 2)}`;
  }

  private array(node: Json, indent: string): string {
    const item = this.label(node.items as Json, indent);
    return item.includes(' | ') ? `(${item})[]` : `${item}[]`;
  }

  private object(node: Json, indent: string): string {
    const properties = Object.entries((node.properties ?? {}) as Record<string, Json>);
    if (properties.length === 0) {
      const values = node.additionalProperties as Json | undefined;
      return `Record<string, ${values ? this.label(values, indent) : 'unknown'}>`;
    }
    const required = new Set((node.required ?? []) as string[]);
    const inner = `${indent}  `;
    const lines = properties.map(([key, value]) => {
      const optional = required.has(key) ? '' : '?';
      return `${inner}${propertyKey(key)}${optional}: ${this.label(value, inner)};`;
    });
    return `{\n${lines.join('\n')}\n${indent}}`;
  }
}

function row(mapper: TypeMapper, name: string, value: Json, required: boolean): ResultRow {
  const target = mapper.resolve(value);
  const pattern = (value.pattern ?? target.pattern) as string | undefined;
  return {
    name,
    type: mapper.label(value),
    required,
    description:
      (value.description as string | undefined) ?? (target.description as string | undefined) ?? '',
    ...(pattern ? { pattern } : {}),
  };
}

function fields(mapper: TypeMapper, node: Json, prefix: string): ResultRow[] {
  const required = new Set((node.required ?? []) as string[]);
  return Object.entries((node.properties ?? {}) as Record<string, Json>).map(([key, value]) =>
    row(mapper, `${prefix}${key}`, value, required.has(key)),
  );
}

/** The object a node holds fields of, through a `$ref` or an array, if it has any. */
function objectOf(mapper: TypeMapper, node: Json): Json | undefined {
  const target = mapper.resolve(node);
  const hasFields = target.type === 'object' && Object.keys(target.properties ?? {}).length > 0;
  return hasFields ? target : undefined;
}

/**
 * Field rows of an object, nested objects expanded under dotted names (`StartState.BlockHash`)
 * and arrays of objects under `[]` (`BatchInfo[].Number`). `refs` holds the `$ref`s already
 * expanded on this path, so a cycle stops at its name.
 */
function nestedFields(mapper: TypeMapper, node: Json, prefix: string, refs: string[]): ResultRow[] {
  const required = new Set((node.required ?? []) as string[]);
  return Object.entries((node.properties ?? {}) as Record<string, Json>).flatMap(([key, value]) => {
    const name = `${prefix}${key}`;
    const own = row(mapper, name, value, required.has(key));
    const items =
      mapper.resolve(value).type === 'array' ? (mapper.resolve(value).items as Json) : undefined;
    const child = items ?? value;
    const ref = child.$ref as string | undefined;
    const target = objectOf(mapper, child);
    if (!target || (ref && refs.includes(ref))) return [own];
    const title = ref ? mapper.target(ref).name : 'object';
    const type = items ? `${title}[]` : title;
    const next = ref ? [...refs, ref] : refs;
    return [
      { ...own, type },
      ...nestedFields(mapper, target, `${name}${items ? '[].' : '.'}`, next),
    ];
  });
}

/** Whether a schema holds `type: integer`, directly or through a `$ref`. */
function hasInteger(mapper: TypeMapper, node: unknown, seen = new Set<string>()): boolean {
  if (Array.isArray(node)) return node.some((n) => hasInteger(mapper, n, seen));
  if (typeof node !== 'object' || node === null) return false;
  const json = node as Json;
  if (json.type === 'integer') return true;
  const ref = json.$ref as string | undefined;
  if (ref) {
    if (seen.has(ref)) return false;
    seen.add(ref);
    if (hasInteger(mapper, mapper.target(ref).node, seen)) return true;
  }
  return Object.entries(json).some(
    ([key, value]) =>
      !['examples', 'default', 'const', 'enum'].includes(key) && hasInteger(mapper, value, seen),
  );
}

function paramRows(mapper: TypeMapper, params: Json | undefined): ParamRow[] {
  const required = (params?.minItems ?? 0) as number;
  return ((params?.prefixItems ?? []) as Json[]).map((item, i) => {
    const ref = item.$ref as string | undefined;
    const target = objectOf(mapper, item);
    return {
      name: item.title as string,
      type: ref ? mapper.target(ref).name : mapper.label(item),
      required: i < required,
      description: (item.description as string | undefined) ?? '',
      ...('default' in item ? { default: item.default } : {}),
      fields: target ? nestedFields(mapper, target, '', ref ? [ref] : []) : [],
    };
  });
}

/** Result rows: the fields of an object result, else the whole result plus any item fields. */
function resultRows(mapper: TypeMapper, result: Json): ResultRow[] {
  const top = row(mapper, 'result', result, true);
  const variants = (result.oneOf ?? [result]) as Json[];
  const values = variants.map((v) => mapper.resolve(v)).filter((v) => v.type !== 'null');
  const value = values.length === 1 ? values[0] : undefined;
  const hasFields = (n: Json | undefined) =>
    n?.type === 'object' && Object.keys(n.properties ?? {}).length > 0;
  if (hasFields(value)) {
    const own = fields(mapper, value as Json, '');
    return values.length === variants.length ? own : [top, ...own];
  }
  const item = value?.type === 'array' ? mapper.resolve(value.items as Json) : undefined;
  return hasFields(item) ? [top, ...fields(mapper, item as Json, '[].')] : [top];
}

/**
 * Result rows and Go definition for the method whose operationId is `id`.
 *
 * Args:
 *   doc: The OpenAPI document, with its `$ref`s unresolved.
 *   id: The JSON-RPC method name, which is the operation's operationId.
 */
export function methodTypes(doc: Json, id: string): MethodTypes {
  const op = Object.values((doc.paths ?? {}) as Record<string, { post?: Json }>).find(
    ({ post }) => post?.operationId === id,
  )?.post;
  if (!op) throw new Error(`${id}: no such operation in the OpenAPI document`);
  const go = op['x-arbitrum-go'];
  if (typeof go !== 'string') {
    throw new Error(`${id}: no x-arbitrum-go; run node scripts/extract-go-definitions.ts`);
  }
  const mapper = new TypeMapper(doc, id);
  const response = op.responses['200'].content['application/json'].schema as Json;
  const result = mapper.resolve((response.oneOf as Json[])[0]).properties.result as Json;
  const request = op.requestBody?.content?.['application/json']?.schema as Json | undefined;
  const params = request ? (mapper.resolve(request).properties?.params as Json) : undefined;
  const paramsSchema = params ? mapper.resolve(params) : undefined;

  return {
    go,
    params: paramRows(mapper, paramsSchema),
    result: resultRows(mapper, result),
    example: mapper.example(result),
    integers: hasInteger(mapper, [paramsSchema, result]),
  };
}
