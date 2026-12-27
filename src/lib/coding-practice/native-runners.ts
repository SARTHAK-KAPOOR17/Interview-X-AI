import type { CodingLanguageKey } from "@/lib/coding/types";
import type { ValueType } from "./types";

/** Starters and stdin/stdout harnesses for the languages that run on the code server. */
type PracticeValueType = Exclude<ValueType, "list" | "tree" | "bool[]" | "double[]">;
type Contract = { params: PracticeValueType[]; result: PracticeValueType };
/** C++ and Java take every type. */
type FullContract = { params: ValueType[]; result: ValueType };
export type Shape = { name: string; params: Array<{ name: string; type: ValueType }>; result: ValueType };

/** Go, Rust and PHP are not offered: they only run on Judge0, with no local fallback. To bring one back, add it here and to languageMatchers in coding/judge0.ts. */
const OFFERED = new Set<CodingLanguageKey>(["c", "cpp", "java", "csharp"]);

/** C and C# do without lists, trees, bool[] and double[]. C has no simple form for lists of strings either. */
export function supportsLanguage(problem: Shape, language: CodingLanguageKey): boolean {
  if (!OFFERED.has(language)) return false;
  if (language === "cpp" || language === "java") return true;
  const types = [...problem.params.map((p) => p.type), problem.result];
  if (types.some((type) => ["list", "tree", "bool[]", "double[]"].includes(type))) return false;
  return language !== "c" || !(types.includes("string[]") || problem.result === "string[][]");
}
const fullContractOf = (problem: Shape): FullContract => ({ params: problem.params.map((p) => p.type), result: problem.result });
const contractOf = (problem: Shape) => ({ params: problem.params.map((p) => p.type), result: problem.result }) as Contract;
const RESERVED = new Set(["from", "in", "is", "to", "base", "params", "string", "char", "int", "long", "new", "range", "type", "func", "map", "len", "match", "move", "ref", "fn", "let", "mut", "case", "default", "switch", "register", "signed", "short", "double", "float", "class", "public", "static", "final", "this", "out", "object", "lock", "checked", "fixed", "event", "namespace", "using", "operator", "delete", "union", "struct", "enum", "const", "var", "package", "interface", "select", "chan", "go", "defer", "template", "box", "use"]);
const safe = (name: string) => (RESERVED.has(name) ? `${name}Value` : name);
const parameterNames = (problem: Shape) => problem.params.map((p) => safe(p.name));

const cppType: Record<ValueType, string> = { "bool[]": "vector<bool>", "double[]": "vector<double>", list: "ListNode*", tree: "TreeNode*", int: "int", double: "double", bool: "bool", string: "string", "int[]": "vector<int>", "string[]": "vector<string>", "int[][]": "vector<vector<int>>", "string[][]": "vector<vector<string>>" };
const javaType: Record<ValueType, string> = { "bool[]": "boolean[]", "double[]": "double[]", list: "ListNode", tree: "TreeNode", int: "int", double: "double", bool: "boolean", string: "String", "int[]": "int[]", "string[]": "String[]", "int[][]": "int[][]", "string[][]": "String[][]" };
const goType: Record<PracticeValueType, string> = { int: "int", double: "float64", bool: "bool", string: "string", "int[]": "[]int", "string[]": "[]string", "int[][]": "[][]int", "string[][]": "[][]string" };
const csharpType: Record<PracticeValueType, string> = { int: "int", double: "double", bool: "bool", string: "string", "int[]": "int[]", "string[]": "string[]", "int[][]": "int[][]", "string[][]": "string[][]" };
const rustType: Record<PracticeValueType, string> = { int: "i64", double: "f64", bool: "bool", string: "String", "int[]": "Vec<i64>", "string[]": "Vec<String>", "int[][]": "Vec<Vec<i64>>", "string[][]": "Vec<Vec<String>>" };

function upperFirst(value: string) { return value[0]?.toUpperCase() + value.slice(1); }
function snake(value: string) { return value.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase(); }
function paramName(language: "go" | "csharp" | "rust" | "php", name: string) { return language === "php" ? `$${name}` : language === "rust" ? snake(name) : name; }

export function generateAdditionalStarter(problem: Shape, language: "go" | "csharp" | "rust" | "php"): string {
  const spec = contractOf(problem), name = problem.name, parameters = parameterNames(problem);
  const candidateName = language === "go" || language === "csharp" ? upperFirst(name) : language === "rust" ? snake(name) : name;
  const types = language === "go" ? goType : language === "csharp" ? csharpType : rustType;
  const args = spec.params.map((type, i) => {
    const id = paramName(language, parameters[i] || `arg${i}`);
    return language === "csharp" ? `${types[type]} ${id}` : language === "rust" ? `${id}: ${types[type]}` : `${id} ${types[type]}`;
  }).join(", ");
  const result = types[spec.result];
  const empty = spec.result === "bool" ? "false" : spec.result === "double" ? "0.0" : spec.result === "string" ? (language === "rust" ? "String::new()" : '""') : spec.result.endsWith("[]") ? (language === "rust" ? "Vec::new()" : language === "go" ? "nil" : `new ${result.replace("[]", "[0]")}`) : "0";
  if (language === "go") return `func ${candidateName}(${args}) ${result} {\n    // Write your solution here.\n    return ${empty}\n}`;
  if (language === "csharp") return `public class Solution {\n    public ${result} ${candidateName}(${args}) {\n        // Write your solution here.\n        return ${empty};\n    }\n}`;
  if (language === "rust") return `fn ${candidateName}(${args}) -> ${result} {\n    // Write your solution here.\n    ${empty}\n}`;
  const phpArgs = spec.params.map((_, i) => paramName("php", parameters[i] || `arg${i}`)).join(", ");
  const phpEmpty = spec.result === "bool" ? "false" : spec.result === "string" ? "''" : spec.result === "double" ? "0.0" : spec.result.endsWith("[]") ? "[]" : "0";
  return `function ${candidateName}(${phpArgs}) {\n    // Write your solution here.\n    return ${phpEmpty};\n}`;
}

/** The node types are defined by the harness. The starter shows what they look like. */
function nodeTypes({ params, result }: FullContract, language: "cpp" | "java"): string {
  const uses = (type: ValueType) => result === type || params.includes(type);
  const notes = language === "cpp"
    ? [uses("list") && "struct ListNode { int val; ListNode* next; };", uses("tree") && "struct TreeNode { int val; TreeNode* left; TreeNode* right; };"]
    : [uses("list") && "class ListNode { int val; ListNode next; }", uses("tree") && "class TreeNode { int val; TreeNode left, right; }"];
  return notes.filter(Boolean).map((note) => `// ${note}\n`).join("");
}

export function generateNativeStarter(problem: Shape, language: "cpp" | "java"): string {
  const spec = fullContractOf(problem), name = problem.name, parameters = parameterNames(problem);
  const args = spec.params.map((type, index) => `${language === "cpp" && type.endsWith("[]") ? `${cppType[type]}&` : language === "cpp" ? cppType[type] : javaType[type]} ${parameters[index] || `arg${index}`}`).join(", ");
  const result = language === "cpp" ? cppType[spec.result] : javaType[spec.result];
  const none = language === "cpp" ? "nullptr" : "null", emptyList = language === "cpp" ? "{}" : `new ${result}{ }`;
  const empty = spec.result === "bool" ? "false" : spec.result === "double" ? "0.0" : spec.result === "string" ? '""' : spec.result === "list" || spec.result === "tree" ? none : spec.result.endsWith("[]") ? emptyList : "0";
  const nodes = nodeTypes(spec, language);
  if (language === "cpp") return `${nodes}class Solution {\npublic:\n    ${result} ${name}(${args}) {\n        // Write your solution here.\n        return ${empty};\n    }\n};`;
  return `${nodes}class Solution {\n    public ${result} ${name}(${args}) {\n        // Write your solution here.\n        return ${empty};\n    }\n}`;
}

export function generateCStarter(problem: Shape): string {
  const spec = contractOf(problem), name = problem.name, parameters = parameterNames(problem);
  const cArgs = spec.params.flatMap((type, index) => {
    const id = parameters[index] || `arg${index}`;
    if (type === "int[]") return [`int* ${id}`, `int ${id}Size`];
    if (type === "int[][]") return [`int** ${id}`, `int ${id}Rows`, `int* ${id}ColumnSizes`];
    if (type === "string[][]") return [`char*** ${id}`, `int ${id}Rows`, `int* ${id}ColumnSizes`];
    if (type === "string") return [`char* ${id}`];
    if (type === "double") return [`double ${id}`];
    return [`int ${id}`];
  });
  const cResult = spec.result === "bool" ? "int" : spec.result === "double" ? "double" : spec.result === "string" ? "char*" : spec.result === "int[][]" ? "int**" : spec.result === "int[]" ? "int*" : "int";
  const outArgs = spec.result === "int[]" ? ", int* returnSize" : spec.result === "int[][]" ? ", int* returnSize, int** returnColumnSizes" : "";
  const fallback = spec.result === "bool" ? "return 0;" : spec.result === "double" ? "return 0.0;" : spec.result === "string" ? 'return "";' : spec.result.endsWith("[]") ? "*returnSize = 0; return NULL;" : "return 0;";
  return `#include <limits.h>\n#include <stddef.h>\n${cResult} ${name}(${[...cArgs, ...(outArgs ? outArgs.slice(2).split(", ") : [])].join(", ")}) {\n    // Write your solution here.\n    ${fallback}\n}`;
}

const cppRuntime = String.raw`
#include <bits/stdc++.h>
using namespace std;
struct J { char k='n'; string s; vector<J> a; };
struct JP { string s; size_t i=0; void ws(){while(i<s.size()&&isspace((unsigned char)s[i]))i++;} string str(){string o; i++; while(i<s.size()){char c=s[i++]; if(c=='"')break; if(c=='\\'&&i<s.size()){char e=s[i++]; if(e=='n')o+='\n';else if(e=='r')o+='\r';else if(e=='t')o+='\t';else if(e=='b')o+='\b';else if(e=='f')o+='\f';else if(e=='u'&&i+4<=s.size()){unsigned v=0;for(int x=0;x<4;x++){char h=s[i++];v=v*16+(h>='0'&&h<='9'?h-'0':tolower(h)-'a'+10);} if(v<128)o+=(char)v;else o+='?';}else o+=e;}else o+=c;}return o;} J val(){ws();J v;if(i>=s.size())return v;char c=s[i]; if(c=='['){v.k='a';i++;ws();while(i<s.size()&&s[i]!=']'){v.a.push_back(val());ws();if(i<s.size()&&s[i]==','){i++;ws();}else break;}if(i<s.size())i++;}else if(c=='"'){v.k='s';v.s=str();}else{size_t b=i;while(i<s.size()&&s[i]!=','&&s[i]!=']'&&!isspace((unsigned char)s[i]))i++;v.s=s.substr(b,i-b);v.k=v.s=="true"?'b':v.s=="false"?'b':v.s=="null"?'n':'d';}return v;} };
int ji(const J&v){return stoi(v.s);} double jd(const J&v){return stod(v.s);} bool jb(const J&v){return v.s=="true";} string js(const J&v){return v.s;}
vector<int> jai(const J&v){vector<int>o;for(auto&x:v.a)o.push_back(ji(x));return o;} vector<string> jas(const J&v){vector<string>o;for(auto&x:v.a)o.push_back(js(x));return o;} vector<vector<int>> jaai(const J&v){vector<vector<int>>o;for(auto&x:v.a)o.push_back(jai(x));return o;} vector<vector<string>> jaas(const J&v){vector<vector<string>>o;for(auto&x:v.a){vector<string>r;for(auto&y:x.a)r.push_back(js(y));o.push_back(r);}return o;}
string qj(const string&s){string o="\"";for(char c:s){if(c=='"'||c=='\\')o+='\\';if(c=='\n')o+="\\n";else if(c=='\r')o+="\\r";else if(c=='\t')o+="\\t";else o+=c;}return o+'"';}
struct ListNode { int val; ListNode* next; ListNode(int v=0,ListNode* n=nullptr):val(v),next(n){} };
struct TreeNode { int val; TreeNode* left; TreeNode* right; TreeNode(int v=0,TreeNode* l=nullptr,TreeNode* r=nullptr):val(v),left(l),right(r){} };
vector<bool> jab(const J&v){vector<bool>o;for(auto&x:v.a)o.push_back(jb(x));return o;} vector<double> jad(const J&v){vector<double>o;for(auto&x:v.a)o.push_back(jd(x));return o;}
ListNode* jl(const J&v){ListNode head;ListNode*at=&head;for(auto&x:v.a){at->next=new ListNode(ji(x));at=at->next;}return head.next;}
TreeNode* jt(const J&v){if(v.a.empty()||v.a[0].k=='n')return nullptr;TreeNode*root=new TreeNode(ji(v.a[0]));vector<TreeNode*>q{root};size_t i=1;for(size_t h=0;h<q.size()&&i<v.a.size();h++){if(i<v.a.size()){if(v.a[i].k!='n'){q[h]->left=new TreeNode(ji(v.a[i]));q.push_back(q[h]->left);}i++;}if(i<v.a.size()){if(v.a[i].k!='n'){q[h]->right=new TreeNode(ji(v.a[i]));q.push_back(q[h]->right);}i++;}}return root;}
void outj(ListNode*n){size_t c=0;cout<<'[';for(;n;n=n->next){if(++c>200000){cerr<<"The returned list has a cycle.";exit(1);}if(c>1)cout<<',';cout<<n->val;}cout<<']';}
void outj(TreeNode*root){vector<TreeNode*>q;if(root)q.push_back(root);for(size_t h=0;h<q.size();h++){if(q.size()>400000){cerr<<"The returned tree has a cycle.";exit(1);}if(q[h]){q.push_back(q[h]->left);q.push_back(q[h]->right);}}while(!q.empty()&&!q.back())q.pop_back();cout<<'[';for(size_t i=0;i<q.size();i++){if(i)cout<<',';if(q[i])cout<<q[i]->val;else cout<<"null";}cout<<']';}
void outj(bool v){cout<<(v?"true":"false");} void outj(const string&v){cout<<qj(v);} template<class T> void outj(const T&v){cout<<v;} template<class T> void outj(const vector<T>&v){cout<<'[';for(size_t i=0;i<v.size();i++){if(i)cout<<',';outj(v[i]);}cout<<']';}
`;

const javaRuntime = String.raw`
import java.io.*;import java.util.*;import java.lang.reflect.*;
class JsonParser { String s; int i=0; JsonParser(String s){this.s=s;} void ws(){while(i<s.length()&&Character.isWhitespace(s.charAt(i)))i++;} Object value(){ws();char c=s.charAt(i);if(c=='['){i++;List<Object>a=new ArrayList<>();ws();while(i<s.length()&&s.charAt(i)!=']'){a.add(value());ws();if(s.charAt(i)==','){i++;ws();}else break;}i++;return a;}if(c=='"'){i++;StringBuilder b=new StringBuilder();while(i<s.length()){char x=s.charAt(i++);if(x=='"')break;if(x=='\\'&&i<s.length()){char e=s.charAt(i++);switch(e){case 'n':b.append('\n');break;case 'r':b.append('\r');break;case 't':b.append('\t');break;case 'b':b.append('\b');break;case 'f':b.append('\f');break;default:b.append(e);}}else b.append(x);}return b.toString();}int a=i;while(i<s.length()&&",]} \r\n\t".indexOf(s.charAt(i))<0)i++;String n=s.substring(a,i);if(n.equals("true"))return true;if(n.equals("false"))return false;if(n.equals("null"))return null;return n.matches(".*[.eE].*")?Double.valueOf(n):Integer.valueOf(n);} }
class ListNode { int val; ListNode next; ListNode(){} ListNode(int val){this.val=val;} ListNode(int val,ListNode next){this.val=val;this.next=next;} }
class TreeNode { int val; TreeNode left,right; TreeNode(){} TreeNode(int val){this.val=val;} TreeNode(int val,TreeNode left,TreeNode right){this.val=val;this.left=left;this.right=right;} }
class RunnerUtil {
static boolean[] jab(Object x){List<?>a=(List<?>)x;boolean[]r=new boolean[a.size()];for(int i=0;i<r.length;i++)r[i]=jb(a.get(i));return r;} static double[] jad(Object x){List<?>a=(List<?>)x;double[]r=new double[a.size()];for(int i=0;i<r.length;i++)r[i]=jd(a.get(i));return r;}
static ListNode jl(Object x){ListNode head=new ListNode(),at=head;for(Object v:(List<?>)x)at=at.next=new ListNode(ji(v));return head.next;}
static TreeNode jt(Object x){List<?>a=(List<?>)x;if(a.isEmpty()||a.get(0)==null)return null;TreeNode root=new TreeNode(ji(a.get(0)));List<TreeNode>q=new ArrayList<>();q.add(root);int i=1;for(int h=0;h<q.size()&&i<a.size();h++){Object l=a.get(i++);if(l!=null)q.add(q.get(h).left=new TreeNode(ji(l)));if(i<a.size()){Object r=a.get(i++);if(r!=null)q.add(q.get(h).right=new TreeNode(ji(r)));}}return root;}
static List<Object> nodes(ListNode n){List<Object>o=new ArrayList<>();for(;n!=null;n=n.next){if(o.size()>200000)throw new RuntimeException("The returned list has a cycle.");o.add(n.val);}return o;}
static List<Object> nodes(TreeNode root){List<TreeNode>q=new ArrayList<>();List<Object>o=new ArrayList<>();if(root!=null)q.add(root);for(int h=0;h<q.size();h++){if(q.size()>400000)throw new RuntimeException("The returned tree has a cycle.");TreeNode n=q.get(h);o.add(n==null?null:n.val);if(n!=null){q.add(n.left);q.add(n.right);}}while(!o.isEmpty()&&o.get(o.size()-1)==null)o.remove(o.size()-1);return o;}
static int ji(Object x){return ((Number)x).intValue();} static double jd(Object x){return ((Number)x).doubleValue();} static boolean jb(Object x){return (Boolean)x;} static int[] jai(Object x){List<?>a=(List<?>)x;int[]r=new int[a.size()];for(int i=0;i<r.length;i++)r[i]=ji(a.get(i));return r;} static String[] jas(Object x){List<?>a=(List<?>)x;return a.toArray(new String[0]);} static int[][] jaai(Object x){List<?>a=(List<?>)x;int[][]r=new int[a.size()][];for(int i=0;i<r.length;i++)r[i]=jai(a.get(i));return r;} static String[][] jaas(Object x){List<?>a=(List<?>)x;String[][]r=new String[a.size()][];for(int i=0;i<r.length;i++){List<?>row=(List<?>)a.get(i);r[i]=row.toArray(new String[0]);}return r;} static String json(Object x){if(x==null)return "null";if(x instanceof String){String s=(String)x;return "\""+s.replace("\\","\\\\").replace("\"","\\\"").replace("\n","\\n").replace("\r","\\r").replace("\t","\\t")+"\"";}if(x instanceof Boolean||x instanceof Number)return x.toString();StringBuilder b=new StringBuilder("[");if(x instanceof Iterable){boolean f=true;for(Object y:(Iterable<?>)x){if(!f)b.append(',');f=false;b.append(json(y));}}else if(x.getClass().isArray()){for(int i=0;i<Array.getLength(x);i++){if(i>0)b.append(',');b.append(json(Array.get(x,i)));}}else return "null";return b.append(']').toString();}
}
`;

const cRuntime = String.raw`
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <limits.h>
#include <math.h>
typedef struct { char type; char *text; int count; int *child; } JNode;
static JNode nodes[300000]; static int nodeCount=0; static char input[4000000]; static int pos=0;
static void ws(){while(input[pos]&&isspace((unsigned char)input[pos]))pos++;}
static int addNode(char type){int id=nodeCount++;nodes[id].type=type;nodes[id].text=NULL;nodes[id].count=0;nodes[id].child=NULL;return id;}
static void addChild(int id,int child){nodes[id].child=(int*)realloc(nodes[id].child,sizeof(int)*(nodes[id].count+1));nodes[id].child[nodes[id].count++]=child;}
static char* parseString(){pos++;size_t cap=32;char* out=(char*)malloc(cap);int n=0;while(input[pos]&&input[pos]!='"'){char c=input[pos++];if(c=='\\'){char e=input[pos++];switch(e){case 'n':c='\n';break;case 'r':c='\r';break;case 't':c='\t';break;case 'b':c='\b';break;case 'f':c='\f';break;case 'u':{unsigned v=0;for(int k=0;k<4&&input[pos];k++){char h=input[pos++];v=v*16+(unsigned)(isdigit((unsigned char)h)?h-'0':tolower((unsigned char)h)-'a'+10);}c=(v<128)?(char)v:'?';break;}default:c=e;}}if((size_t)n+2>cap){cap*=2;out=(char*)realloc(out,cap);}out[n++]=c;}if(input[pos]=='"')pos++;out[n]=0;return out;}
static int value(){ws();char c=input[pos];if(c=='['){int id=addNode('a');pos++;ws();while(input[pos]&&input[pos]!=']'){addChild(id,value());ws();if(input[pos]==','){pos++;ws();}else break;}if(input[pos]==']')pos++;return id;}if(c=='"'){int id=addNode('s');nodes[id].text=parseString();return id;}int start=pos;while(input[pos]&&input[pos]!=','&&input[pos]!=']'&&!isspace((unsigned char)input[pos]))pos++;int id=addNode(c=='t'||c=='f'?'b':c=='n'?'n':'d');nodes[id].text=(char*)malloc((size_t)(pos-start)+1);memcpy(nodes[id].text,input+start,(size_t)(pos-start));nodes[id].text[pos-start]=0;return id;}
static int child(int id,int i){return nodes[id].child[i];} static int jint(int id){return atoi(nodes[id].text);} static double jdouble(int id){return atof(nodes[id].text);} static int jbool(int id){return strcmp(nodes[id].text,"true")==0;} static char* jstring(int id){return nodes[id].text;}
static int* jintArray(int id,int* size){*size=nodes[id].count;int* a=(int*)malloc(sizeof(int)*(*size?*size:1));for(int i=0;i<*size;i++)a[i]=jint(child(id,i));return a;}
static int** jintMatrix(int id,int* rows,int** cols){*rows=nodes[id].count;*cols=(int*)malloc(sizeof(int)*(*rows?*rows:1));int** a=(int**)malloc(sizeof(int*)*(*rows?*rows:1));for(int i=0;i<*rows;i++)a[i]=jintArray(child(id,i),&(*cols)[i]);return a;}
static char*** jstringMatrix(int id,int* rows,int** cols){*rows=nodes[id].count;*cols=(int*)malloc(sizeof(int)*(*rows?*rows:1));char*** a=(char***)malloc(sizeof(char**)*(*rows?*rows:1));for(int i=0;i<*rows;i++){int row=child(id,i);(*cols)[i]=nodes[row].count;a[i]=(char**)malloc(sizeof(char*)*((*cols)[i]?(*cols)[i]:1));for(int j=0;j<(*cols)[i];j++)a[i][j]=jstring(child(row,j));}return a;}
static void qout(const char*s){putchar('"');for(;*s;s++){unsigned char c=(unsigned char)*s;if(c=='"'||c=='\\'){putchar('\\');putchar(c);}else if(c=='\n')fputs("\\n",stdout);else if(c=='\r')fputs("\\r",stdout);else if(c=='\t')fputs("\\t",stdout);else putchar(c);}putchar('"');}
static void outIntArray(const int*a,int n){putchar('[');for(int i=0;i<n;i++){if(i)putchar(',');printf("%d",a[i]);}putchar(']');}
static void outIntMatrix(int**a,int n,int*cols){putchar('[');for(int i=0;i<n;i++){if(i)putchar(',');outIntArray(a[i],cols[i]);}putchar(']');}
`;

const goRuntime = String.raw`package main
import("encoding/json";"fmt";"io";"os")
func readArg[T any](a []json.RawMessage,i int) T {var v T;if err:=json.Unmarshal(a[i],&v);err!=nil{panic(err)};return v}
`;
const csRuntime = String.raw`using System;using System.Collections.Generic;using System.Web.Script.Serialization;using System.Linq;
static class PracticeJson { public static object[] Args(){var s=new JavaScriptSerializer();return (object[])s.DeserializeObject(Console.In.ReadToEnd());} public static int I(object x){return Convert.ToInt32(x);} public static double D(object x){return Convert.ToDouble(x);} public static bool B(object x){return Convert.ToBoolean(x);} public static string S(object x){return (string)x;} public static int[] IA(object x){return Array.ConvertAll((object[])x,I);} public static string[] SA(object x){return Array.ConvertAll((object[])x,S);} public static int[][] I2(object x){return Array.ConvertAll((object[])x,IA);} public static string[][] S2(object x){return Array.ConvertAll((object[])x,y=>Array.ConvertAll((object[])y,S));} }
`;
const phpRuntime = String.raw`<?php
$args=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
`;
const rustRuntime = String.raw`use std::io::{self,Read};
#[derive(Clone)] enum J{Null,Bool(bool),Num(String),Str(String),Arr(Vec<J>)}
struct Parser{c:Vec<char>,i:usize}
impl Parser{fn ws(&mut self){while self.i<self.c.len()&&self.c[self.i].is_whitespace(){self.i+=1}}fn string(&mut self)->String{self.i+=1;let mut o=String::new();while self.i<self.c.len(){let c=self.c[self.i];self.i+=1;if c=='"'{break}if c=='\\'&&self.i<self.c.len(){let e=self.c[self.i];self.i+=1;match e{'n'=>o.push('\n'),'r'=>o.push('\r'),'t'=>o.push('\t'),'b'=>o.push('\u{8}'),'f'=>o.push('\u{c}'),'u'=>{let mut v=0u32;for _ in 0..4{let h=self.c[self.i].to_digit(16).unwrap_or(0);v=v*16+h;self.i+=1}if let Some(x)=char::from_u32(v){o.push(x)}},x=>o.push(x)}}else{o.push(c)}}o}fn val(&mut self)->J{self.ws();let c=self.c[self.i];if c=='['{self.i+=1;let mut a=Vec::new();self.ws();while self.i<self.c.len()&&self.c[self.i]!=']'{a.push(self.val());self.ws();if self.c[self.i]==','{self.i+=1}else{break}}if self.i<self.c.len(){self.i+=1}return J::Arr(a)}if c=='"'{return J::Str(self.string())}let s=self.i;while self.i<self.c.len()&&self.c[self.i]!=','&&self.c[self.i]!=']'&&!self.c[self.i].is_whitespace(){self.i+=1}let t:String=self.c[s..self.i].iter().collect();match t.as_str(){"true"=>J::Bool(true),"false"=>J::Bool(false),"null"=>J::Null,_=>J::Num(t)}}}
fn ji(j:&J)->i64{if let J::Num(x)=j{x.parse().unwrap_or(0)}else{0}}fn jd(j:&J)->f64{if let J::Num(x)=j{x.parse().unwrap_or(0.0)}else{0.0}}fn jb(j:&J)->bool{if let J::Bool(x)=j{*x}else{false}}fn js(j:&J)->String{if let J::Str(x)=j{x.clone()}else{String::new()}}
fn jai(j:&J)->Vec<i64>{if let J::Arr(a)=j{a.iter().map(ji).collect()}else{vec![]}}fn jas(j:&J)->Vec<String>{if let J::Arr(a)=j{a.iter().map(js).collect()}else{vec![]}}fn jaai(j:&J)->Vec<Vec<i64>>{if let J::Arr(a)=j{a.iter().map(jai).collect()}else{vec![]}}fn jaas(j:&J)->Vec<Vec<String>>{if let J::Arr(a)=j{a.iter().map(|r|if let J::Arr(v)=r{v.iter().map(js).collect()}else{vec![]}).collect()}else{vec![]}}
fn q(s:&str)->String{let mut o=String::from("\"");for c in s.chars(){match c{'"'=>o.push_str("\\\""),'\\'=>o.push_str("\\\\"),'\n'=>o.push_str("\\n"),'\r'=>o.push_str("\\r"),'\t'=>o.push_str("\\t"),x=>o.push(x)}}o.push('"');o}
trait Out{fn out(&self)->String;}impl Out for bool{fn out(&self)->String{self.to_string()}}impl Out for i64{fn out(&self)->String{self.to_string()}}impl Out for f64{fn out(&self)->String{self.to_string()}}impl Out for String{fn out(&self)->String{q(self)}}impl<T:Out> Out for Vec<T>{fn out(&self)->String{format!("[{}]",self.iter().map(|x|x.out()).collect::<Vec<_>>().join(","))}}
`;

function goConvert(type: PracticeValueType, i: number) { return `readArg[${goType[type]}](args,${i})`; }
function csConvert(type: PracticeValueType, i: number) {
  const fn: Record<PracticeValueType, string> = { int: "I", double: "D", bool: "B", string: "S", "int[]": "IA", "string[]": "SA", "int[][]": "I2", "string[][]": "S2" };
  return `PracticeJson.${fn[type]}(args[${i}])`;
}

function additionalHarness(problem: Shape, language: "go" | "csharp" | "rust" | "php"): string {
  const spec = contractOf(problem), name = problem.name;
  const candidateName = language === "go" || language === "csharp" ? upperFirst(name) : language === "rust" ? snake(name) : name;
  if (language === "go") {
    const vars = spec.params.map((type, i) => `arg${i}:=${goConvert(type, i)};`).join("");
    const call = spec.params.map((_, i) => `arg${i}`).join(",");
    return `${goRuntime}\n{{CANDIDATE_CODE}}\nfunc main(){raw,err:=io.ReadAll(os.Stdin);if err!=nil{panic(err)};var args []json.RawMessage;if err=json.Unmarshal(raw,&args);err!=nil{panic(err)};${vars}result:=${candidateName}(${call});out,err:=json.Marshal(result);if err!=nil{panic(err)};fmt.Print(string(out))}`;
  }
  if (language === "csharp") {
    const vars = spec.params.map((type, i) => `var arg${i}=${csConvert(type, i)};`).join("");
    const call = spec.params.map((_, i) => `arg${i}`).join(",");
    return `${csRuntime}\n{{CANDIDATE_CODE}}\npublic static class Program { public static void Main(){var args=PracticeJson.Args();${vars}var solution=new Solution();var result=solution.${candidateName}(${call});Console.Write(new JavaScriptSerializer().Serialize(result));} }`;
  }
  if (language === "rust") {
    const convert: Record<PracticeValueType, string> = { int: "ji", double: "jd", bool: "jb", string: "js", "int[]": "jai", "string[]": "jas", "int[][]": "jaai", "string[][]": "jaas" };
    const vars = spec.params.map((type, i) => `let arg${i}=${convert[type]}(&args[${i}]);`).join("");
    const call = spec.params.map((_, i) => `arg${i}`).join(",");
    return `${rustRuntime}\n{{CANDIDATE_CODE}}\nfn main(){let mut input=String::new();io::stdin().read_to_string(&mut input).unwrap();let mut p=Parser{c:input.chars().collect(),i:0};let args=if let J::Arr(a)=p.val(){a}else{vec![]};${vars}let result=${candidateName}(${call});print!("{}",result.out());}`;
  }
  const args = spec.params.map((_, i) => `$args[${i}]`).join(",");
  return `${phpRuntime}\n{{CANDIDATE_CODE}}\necho json_encode(${candidateName}(${args}),JSON_THROW_ON_ERROR|JSON_PRESERVE_ZERO_FRACTION);`;
}

function cConvert(type: PracticeValueType, index: number): string {
  const fn: Record<PracticeValueType, string> = { int: "jint", double: "jdouble", bool: "jbool", string: "jstring", "int[]": "jintArray", "string[]": "", "int[][]": "jintMatrix", "string[][]": "jstringMatrix" };
  return `${fn[type]}(child(args,${index})${type.endsWith("[]") ? `,&arg${index}Size` : ""})`;
}

function cHarness(problem: Shape): string {
  const spec = contractOf(problem), name = problem.name;
  const declarations: string[] = [];
  const callArgs: string[] = [];
  spec.params.forEach((type, index) => {
    const id = `arg${index}`;
    if (type === "int[]") {
      declarations.push(`int ${id}Size=0;int* ${id}=jintArray(child(args,${index}),&${id}Size);`);
      callArgs.push(`${id}`, `${id}Size`);
    } else if (type === "int[][]") {
      declarations.push(`int ${id}Rows=0;int* ${id}ColumnSizes=NULL;int** ${id}=jintMatrix(child(args,${index}),&${id}Rows,&${id}ColumnSizes);`);
      callArgs.push(id, `${id}Rows`, `${id}ColumnSizes`);
    } else if (type === "string[][]") {
      declarations.push(`int ${id}Rows=0;int* ${id}ColumnSizes=NULL;char*** ${id}=jstringMatrix(child(args,${index}),&${id}Rows,&${id}ColumnSizes);`);
      callArgs.push(id, `${id}Rows`, `${id}ColumnSizes`);
    } else {
      const ctype = type === "string" ? "char*" : type === "double" ? "double" : "int";
      declarations.push(`${ctype} ${id}=${cConvert(type, index)};`);
      callArgs.push(id);
    }
  });
  let invoke: string;
  if (spec.result === "int[]") {
    declarations.push("int resultSize=0;"); invoke = `int* result=${name}(${[...callArgs, "&resultSize"].join(",")});outIntArray(result,resultSize);`;
  } else if (spec.result === "int[][]") {
    declarations.push("int resultSize=0;int* resultColumnSizes=NULL;"); invoke = `int** result=${name}(${[...callArgs, "&resultSize", "&resultColumnSizes"].join(",")});outIntMatrix(result,resultSize,resultColumnSizes);`;
  } else if (spec.result === "string") invoke = `char* result=${name}(${callArgs.join(",")});qout(result?result:"");`;
  else if (spec.result === "double") invoke = `double result=${name}(${callArgs.join(",")});printf("%.15g",result);`;
  else if (spec.result === "bool") invoke = `int result=${name}(${callArgs.join(",")});printf(result?"true":"false");`;
  else invoke = `int result=${name}(${callArgs.join(",")});printf("%d",result);`;
  return `${cRuntime}\n{{CANDIDATE_CODE}}\nint main(void){size_t cap=4000000;size_t n=0;int ch;while((ch=getchar())!=EOF&&n+1<cap)input[n++]=(char)ch;input[n]=0;pos=0;int args=value();${declarations.join("")} ${invoke}return 0;}`;
}

function javaConvert(type: ValueType, index: number): string {
  const fn: Record<ValueType, string> = { "bool[]": "jab", "double[]": "jad", list: "jl", tree: "jt", int: "ji", double: "jd", bool: "jb", string: "(String)", "int[]": "jai", "string[]": "jas", "int[][]": "jaai", "string[][]": "jaas" };
  return type === "string" ? `(String)args.get(${index})` : `RunnerUtil.${fn[type]}(args.get(${index}))`;
}
function cppConvert(type: ValueType, index: number): string {
  const fn: Record<ValueType, string> = { "bool[]": "jab", "double[]": "jad", list: "jl", tree: "jt", int: "ji", double: "jd", bool: "jb", string: "js", "int[]": "jai", "string[]": "jas", "int[][]": "jaai", "string[][]": "jaas" };
  return `${fn[type]}(args.a[${index}])`;
}

function nativeHarness(problem: Shape, language: "cpp" | "java"): string {
  const spec = fullContractOf(problem), name = problem.name;
  if (language === "cpp") {
    const declarations=spec.params.map((type,i)=>`auto arg${i}=${cppConvert(type,i)};`).join("");
    const args = spec.params.map((_, i) => `arg${i}`).join(", ");
    return `${cppRuntime}\n{{CANDIDATE_CODE}}\nint main(){string input((istreambuf_iterator<char>(cin)),{});JP p{input};J args=p.val();${declarations}Solution solution;auto result=solution.${name}(${args});cout<<setprecision(17);outj(result);return 0;}`;
  }
  const args = spec.params.map((type, i) => javaConvert(type, i)).join(", ");
  return `${javaRuntime}\n{{CANDIDATE_CODE}}\npublic class Main { public static void main(String[] z)throws Exception {String s=new String(System.in.readAllBytes());List<?> args=(List<?>)new JsonParser(s).value();Solution solution=new Solution();Object result=${spec.result === "list" || spec.result === "tree" ? `RunnerUtil.nodes(solution.${name}(${args}))` : `solution.${name}(${args})`};System.out.print(RunnerUtil.json(result));} }`;
}

/** Wraps a solution at {{CANDIDATE_CODE}}: reads one JSON array of arguments and prints the JSON result. */
export function harnessFor(problem: Shape, language: CodingLanguageKey): string | null {
  if (!supportsLanguage(problem, language)) return null;
  if (language === "c") return cHarness(problem);
  if (language === "cpp" || language === "java") return nativeHarness(problem, language);
  if (language === "go" || language === "csharp" || language === "rust" || language === "php") return additionalHarness(problem, language);
  return null;
}

/** The candidate's code sits inside a longer program. Error messages must count lines from where it starts. */
export function ownLines(message: string, harness: string, code: string): string {
  const before = harness.split("{{CANDIDATE_CODE}}")[0].split("\n").length - 1, length = code.split("\n").length;
  const own = (line: string) => { const at = Number(line) - before; return at >= 1 && at <= length ? at : null; };
  return message
    .replace(/\b(?:main\.c|main\.cpp|Main\.java):(\d+)(:\d+)?/g, (whole, line) => { const at = own(line); return at ? `line ${at}` : whole; })
    .replace(/^( *)(\d+)( \|)/gm, (whole, space, line, bar) => { const at = own(line); return at ? `${space}${String(at).padStart(line.length)}${bar}` : whole; });
}
