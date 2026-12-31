using System;
using System.Collections.Generic;
using System.Text;

namespace Hydra.GLB {
  public static class MiniJson {
    public static object Parse(string text) {
      var p=new Parser(text);
      var v=p.ParseValue();
      p.SkipWs();
      if(p.i<p.text.Length) throw new FormatException("Trailing JSON data at "+p.i);
      return v;
    }

    sealed class Parser {
      public readonly string text; public int i;
      public Parser(string t){text=t;}
      public void SkipWs(){while(i<text.Length&&char.IsWhiteSpace(text[i]))i++;}
public object ParseValue() {
      SkipWs();
      if(i>=text.Length) throw new FormatException("Unexpected end");
      char c=text[i];
        switch(c) {
          case '{': return ParseObject();
          case '[': return ParseArray();
          case '"': return ParseString();
          case 't': Expect("true"); return true;
          case 'f': Expect("false"); return false;
          case 'n': Expect("null"); return null;
          default: return ParseNumber();
        }
      }
      void Expect(string s){if(text.IndexOf(s,i,StringComparison.Ordinal)!=i)throw new FormatException("Expected "+s);i+=s.Length;}
      Dictionary<string,object> ParseObject() {
        var o=new Dictionary<string,object>();
        i++; SkipWs();
        if(i<text.Length&&text[i]=='}'){i++;return o;}
        while(true) {
          SkipWs();
          if(i>=text.Length||text[i]!='"') throw new FormatException("Expected key");
          string k=ParseString();
          SkipWs();
          if(i>=text.Length||text[i]!=':') throw new FormatException("Expected :");
          i++;
          o[k]=ParseValue();
          SkipWs();
          if(i>=text.Length) throw new FormatException("Unterminated object");
          if(text[i]==','){i++;continue;}
          if(text[i]=='}'){i++;break;}
          throw new FormatException("Expected , or }");
        }
        return o;
      }
      List<object> ParseArray() {
        var l=new List<object>();
        i++; SkipWs();
        if(i<text.Length&&text[i]==']'){i++;return l;}
        while(true) {
          l.Add(ParseValue());
          SkipWs();
          if(i>=text.Length) throw new FormatException("Unterminated array");
          if(text[i]==','){i++;continue;}
          if(text[i]==']'){i++;break;}
          throw new FormatException("Expected , or ]");
        }
        return l;
      }
      string ParseString() {
        i++;
        var sb=new StringBuilder();
        while(i<text.Length) {
          char c=text[i++];
          if(c=='"') return sb.ToString();
          if(c=='\\') {
            if(i>=text.Length) throw new FormatException("Bad escape");
            char e=text[i++];
            switch(e) {
              case '"': sb.Append('"');break;
              case '\\': sb.Append('\\');break;
              case '/': sb.Append('/');break;
              case 'b': sb.Append('\b');break;
              case 'f': sb.Append('\f');break;
              case 'n': sb.Append('\n');break;
              case 'r': sb.Append('\r');break;
              case 't': sb.Append('\t');break;
              case 'u':
                if(i+4>text.Length) throw new FormatException("Bad unicode");
                sb.Append((char)Convert.ToInt32(text.Substring(i,4),16)); i+=4; break;
              default: throw new FormatException("Bad escape");
            }
          } else sb.Append(c);
        }
        throw new FormatException("Unterminated string");
      }
      object ParseNumber() {
        int start=i;
        if(i<text.Length&&(text[i]=='-'||text[i]=='+'))i++;
        while(i<text.Length&&(char.IsDigit(text[i])||text[i]=='.'||text[i]=='e'||text[i]=='E'||text[i]=='+'||text[i]=='-'))i++;
        string s=text.Substring(start,i-start);
        if(double.TryParse(s,System.Globalization.NumberStyles.Float,System.Globalization.CultureInfo.InvariantCulture,out double d)) return d;
        throw new FormatException("Bad number");
      }
    }

    public static Dictionary<string,object> Object(object o) {
      return o as Dictionary<string,object>;
    }
    public static List<object> Array(object o) {
      return o as List<object>;
    }
    public static string Str(object o,string d="") {
      if(o is string s) return s;
      return d;
    }
    public static double Num(object o,double d=0) {
      if(o is double n) return n;
      if(o is int i) return i;
      if(o is float f) return f;
      return d;
    }
    public static bool Has(Dictionary<string,object> o,string k){return o!=null&&o.ContainsKey(k);}
    public static object Get(Dictionary<string,object> o,string k){return o!=null&&o.ContainsKey(k)?o[k]:null;}
  }
}