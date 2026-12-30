import { isIP } from 'node:net';
import { lookup } from 'node:dns/promises';

function privateAddress(address){
 const v=isIP(address);if(v===4){const octets=address.split('.').map(Number);return octets[0]===0||octets[0]===10||octets[0]===127||octets[0]>=224||(octets[0]===169&&octets[1]===254)||(octets[0]===172&&octets[1]>=16&&octets[1]<=31)||(octets[0]===192&&octets[1]===168)||(octets[0]===100&&octets[1]>=64&&octets[1]<=127)||(octets[0]===198&&(octets[1]===18||octets[1]===19));}
 if(v===6){const ip=address.toLowerCase();return ip==='::1'||ip==='::'||ip.startsWith('fc')||ip.startsWith('fd')||ip.startsWith('fe8')||ip.startsWith('fe9')||ip.startsWith('fea')||ip.startsWith('feb')||ip.startsWith('::ffff:');}
 return false;
}
export async function validateProviderEndpoint(value){
 let url;try{url=new URL(value);}catch{throw new Error('Provider endpoint must be a valid URL');}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error('Provider endpoint must use HTTP(S) without credentials, query, or fragment');
 const host=url.hostname.toLowerCase().replace(/^\[|\]$/g,'');
 if(url.protocol==='http:'){
  const local=host==='localhost'||host.endsWith('.localhost')||host==='::1'||(isIP(host)===4&&host.startsWith('127.'));
  if(!local)throw new Error('HTTP provider endpoints are allowed only on loopback; use HTTPS for remote hosts');
 }else{
  if(host==='localhost'||host.endsWith('.localhost')||host.endsWith('.local')||host.endsWith('.internal')||privateAddress(host))throw new Error('Provider endpoint cannot target a private or local address');
  if(!isIP(host)){
   let addresses;try{addresses=await lookup(host,{all:true,verbatim:true});}catch{throw new Error('Provider endpoint hostname could not be resolved');}
   if(!addresses.length||addresses.some(({address})=>privateAddress(address)))throw new Error('Provider endpoint resolves to a private or local address');
  }
 }
 return url.toString().replace(/\/$/,'');
}

function requestSignal(signal,timeoutMs){const timeout=AbortSignal.timeout(Math.min(120000,Math.max(250,timeoutMs||30000)));return signal?AbortSignal.any([signal,timeout]):timeout;}

export class MockProvider {
  constructor(script=[]) { this.script=[...script];this.isMock=true;this.profileType='mock'; }
  async chat({messages,tools=[],signal}) {
    if(signal?.aborted) throw new Error('Request cancelled');
    if(this.script.length) return normalized({...this.script.shift(),provider_id:'mock',model_id:'deterministic-mock'});
    const user=messages.filter(m=>m.role==='user').at(-1)?.content||'';
    return normalized({text:`Mock response: ${user}\n\nNo model call or tool execution was configured for this run.`,toolCalls:[],usage:{input_tokens:0,output_tokens:0},provider_id:'mock',model_id:'deterministic-mock',mock:true});
  }
}

export class OpenAICompatProvider {
  constructor({baseUrl,model,apiKey,timeoutMs=30000,maxTokens=8192,temperature=.2,onUsage}) { this.baseUrl=baseUrl.replace(/\/$/,'');this.model=model;this.apiKey=apiKey;this.timeoutMs=timeoutMs;this.maxTokens=maxTokens;this.temperature=temperature;this.onUsage=onUsage; }
  async chat({messages,tools=[],temperature=.2,max_tokens=1200,signal,json=false,onChunk}) {
    const started=Date.now();const payload={model:this.model,messages,temperature:this.temperature??temperature,max_tokens:Math.min(this.maxTokens??8192,max_tokens),tools:tools.map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.parameters}})),tool_choice:tools.length?'auto':'none'};
    if(json)payload.response_format={type:'json_object'};
    if(onChunk){payload.stream=true;payload.stream_options={include_usage:true};}
    const response=await fetch(`${this.baseUrl}/chat/completions`,{method:'POST',signal:requestSignal(signal,this.timeoutMs),headers:{'content-type':'application/json',...(this.apiKey?{authorization:`Bearer ${this.apiKey}`}:{})},body:JSON.stringify(payload)});
    if(!response.ok) throw new Error(`OpenAI-compatible provider returned HTTP ${response.status}`);
    if(onChunk){let text='',calls=new Map(),usage={input_tokens:0,output_tokens:0};const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';for(;;){const {done,value}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});let parts=buffer.split('\n');buffer=parts.pop();for(const line of parts){if(!line.startsWith('data:'))continue;const data=line.slice(5).trim();if(data==='[DONE]')continue;let item;try{item=JSON.parse(data)}catch{throw new Error('Provider returned malformed streaming data');}const delta=item.choices?.[0]?.delta||{};if(delta.content){text+=delta.content;await onChunk(delta.content);}for(const c of delta.tool_calls||[]){const call=calls.get(c.index)||{id:'',name:'',argumentsText:''};call.id+=c.id||'';call.name+=c.function?.name||'';call.argumentsText+=c.function?.arguments||'';calls.set(c.index,call);}if(item.usage)usage={input_tokens:item.usage.prompt_tokens||0,output_tokens:item.usage.completion_tokens||0};}if(done)break;}const toolCalls=[...calls.values()].map(c=>({id:c.id,name:c.name,arguments:JSON.parse(c.argumentsText||'{}')}));try{this.onUsage?.(usage)}catch{}return normalized({text,toolCalls,usage,finish_reason:'stop',provider_id:this.profileId||'openai-compatible',model_id:this.model,latency_ms:Date.now()-started,stream_complete:true});}
    const data=await response.json(), choice=data.choices?.[0]?.message;if(!choice)throw new Error('Provider response had no message');
    const usage={input_tokens:data.usage?.prompt_tokens||0,output_tokens:data.usage?.completion_tokens||0};try{this.onUsage?.(usage);}catch{}
    return normalized({text:choice.content||'',toolCalls:(choice.tool_calls||[]).map(c=>({id:c.id,name:c.function.name,arguments:JSON.parse(c.function.arguments)})),usage:{...usage,...(data.usage?.prompt_tokens_details?.cached_tokens!==undefined?{cached_tokens:data.usage.prompt_tokens_details.cached_tokens}:{})},metadata:{system_fingerprint:data.system_fingerprint,service_tier:data.service_tier,model:data.model},finish_reason:data.choices?.[0]?.finish_reason,provider_id:this.profileId||'openai-compatible',model_id:this.model,latency_ms:Date.now()-started,request_id:data.id,stream_complete:true});
  }
  async discoverModels(){const response=await fetch(`${this.baseUrl}/models`,{signal:requestSignal(undefined,this.timeoutMs),headers:this.apiKey?{authorization:`Bearer ${this.apiKey}`}:{} });if(!response.ok)throw new Error(`Model discovery returned HTTP ${response.status}`);const data=await response.json();return (data.data||data.models||[]).map(x=>({model_id:x.id||x.name,display_name:x.name||x.id,description:x.description||'',context_window:x.context_length||null,discovery_source:'provider-list',availability:'available'})).filter(x=>x.model_id);}
  async embed(input,{signal}={}){const response=await fetch(`${this.baseUrl}/embeddings`,{method:'POST',signal:requestSignal(signal,this.timeoutMs),headers:{'content-type':'application/json',...(this.apiKey?{authorization:`Bearer ${this.apiKey}`}:{})},body:JSON.stringify({model:this.model,input})});if(!response.ok)throw new Error(`Embedding provider returned HTTP ${response.status}`);const data=await response.json(),items=(data.data||[]).sort((a,b)=>(a.index||0)-(b.index||0));if(!items.length||items.some(item=>!Array.isArray(item.embedding)))throw new Error('Embedding provider returned no valid vectors');return items.map(item=>item.embedding);}
  async health(){const started=Date.now();await this.discoverModels();return {healthy:true,latency_ms:Date.now()-started};}
}

function normalized(value){return {...value,text:value.text||'',toolCalls:value.toolCalls||[],usage:{input_tokens:0,output_tokens:0,...(value.usage||{})},metadata:value.metadata||{},finish_reason:value.finish_reason||null,provider_id:value.provider_id||null,model_id:value.model_id||null,latency_ms:value.latency_ms??null,request_id:value.request_id||null,stream_complete:value.stream_complete??true};}

export class OllamaProvider {
 constructor({baseUrl='http://127.0.0.1:11434',model,timeoutMs=120000,maxTokens=8192,temperature=.2,keepAlive='5m',onUsage}={}){this.baseUrl=baseUrl.replace(/\/$/,'');this.model=model;this.timeoutMs=timeoutMs;this.maxTokens=maxTokens;this.temperature=temperature;this.keepAlive=keepAlive;this.onUsage=onUsage;}
 async request(path,body,signal){const response=await fetch(`${this.baseUrl}${path}`,{method:body?'POST':'GET',signal:requestSignal(signal,this.timeoutMs),headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined});if(!response.ok){if(response.status===404)throw new Error(path==='/api/chat'?`Ollama model unavailable: ${this.model}`:`Ollama endpoint returned HTTP ${response.status}`);if(response.status===400&&path==='/api/chat'&&body?.tools?.length)throw new Error(`Ollama rejected tool calling for model ${this.model}; inspect model capabilities and tool schema.`);throw new Error(`Ollama endpoint returned HTTP ${response.status}`);}return response;}
 async version(){return (await (await this.request('/api/version')).json()).version;}
 async discoverModels(){const data=await (await this.request('/api/tags')).json();return Promise.all((data.models||[]).map(async m=>{let detail={};try{detail=await this.show(m.name)}catch{}const capabilities=detail.capabilities||[],info=detail.model_info||m.model_info||{},context=info['general.context_length']||Object.entries(info).find(([key])=>key.endsWith('.context_length'))?.[1]||null;return {model_id:m.name,display_name:m.name,description:m.details?.family||'',model_family:m.details?.family||null,context_window:context,local_or_remote:'local',supports_streaming:true,supports_tools:capabilities.includes('tools'),supports_embeddings:true,supports_vision:capabilities.includes('vision'),input_modalities:capabilities.includes('vision')?['text','image']:['text'],output_modalities:['text'],discovery_source:'ollama-tags+show',availability:'available',modified_at:m.modified_at,size:m.size,capabilities,capability_verification:'provider-declared-unverified'};}));}
 async show(model=this.model){return (await (await this.request('/api/show',{name:model})).json());}
 async running(){return (await (await this.request('/api/ps')).json()).models||[];}
 async health(){const started=Date.now();const version=await this.version();return {healthy:true,version,latency_ms:Date.now()-started};}
 async embed(input,{signal}={}){const response=await this.request('/api/embed',{model:this.model,input,keep_alive:this.keepAlive},signal);return (await response.json()).embeddings;}
 async chat({messages,tools=[],temperature=.2,max_tokens=1200,signal,json=false,onChunk}={}){const started=Date.now(),apiMessages=messages.map(message=>message.role==='assistant'&&message.tool_calls?{...message,tool_calls:message.tool_calls.map(call=>{let args=call.function?.arguments||{};if(typeof args==='string'){try{args=JSON.parse(args)}catch{args={}}}return {id:call.id,type:'function',function:{name:call.function?.name||call.name,arguments:args}}})}:message),body={model:this.model,messages:apiMessages,tools:tools.map(t=>({type:'function',function:{name:t.name,description:t.description,parameters:t.parameters}})),stream:Boolean(onChunk),keep_alive:this.keepAlive,options:{temperature:this.temperature??temperature,num_predict:Math.min(this.maxTokens??8192,max_tokens)}};if(json)body.format='json';const response=await this.request('/api/chat',body,signal);let text='',toolCalls=[],input=0,output=0,finish=null,requestId=null,metadata={};if(onChunk){const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';for(;;){const {done,value}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});const lines=buffer.split('\n');buffer=lines.pop();for(const line of lines){if(!line.trim())continue;let part;try{part=JSON.parse(line)}catch{throw new Error('Ollama returned malformed streaming data');}const msg=part.message||{};if(msg.content){text+=msg.content;await onChunk(msg.content);}for(const call of msg.tool_calls||[])toolCalls.push({id:call.id||`ollama-${toolCalls.length}`,name:call.function?.name,arguments:call.function?.arguments||{}});if(part.done){input=part.prompt_eval_count||0;output=part.eval_count||0;finish=part.done_reason||'stop';metadata={total_duration:part.total_duration,load_duration:part.load_duration,prompt_eval_duration:part.prompt_eval_duration,eval_duration:part.eval_duration};}}if(done)break;}}else{const data=await response.json(),msg=data.message||{};text=msg.content||'';toolCalls=(msg.tool_calls||[]).map((c,i)=>({id:c.id||`ollama-${i}`,name:c.function?.name,arguments:c.function?.arguments||{}}));input=data.prompt_eval_count||0;output=data.eval_count||0;finish=data.done_reason||'stop';requestId=data.id||null;metadata={total_duration:data.total_duration,load_duration:data.load_duration,prompt_eval_duration:data.prompt_eval_duration,eval_duration:data.eval_duration};}const usage={input_tokens:input,output_tokens:output};try{this.onUsage?.(usage)}catch{}return normalized({text,toolCalls,usage,metadata,finish_reason:finish,provider_id:this.profileId||'ollama',model_id:this.model,latency_ms:Date.now()-started,request_id:requestId,stream_complete:true});}
}

export class AnthropicProvider {
  constructor({apiKey,model='claude-sonnet-4-5',timeoutMs=30000,maxTokens=8192,temperature=.2,onUsage}) { this.apiKey=apiKey;this.model=model;this.timeoutMs=timeoutMs;this.maxTokens=maxTokens;this.temperature=temperature;this.onUsage=onUsage; }
  async chat({messages,tools=[],temperature=.2,max_tokens=1200,signal}) {
    const started=Date.now();const system=messages.filter(m=>m.role==='system').map(m=>m.content).join('\n\n');
    const apiMessages=messages.filter(m=>m.role!=='system').map(m=>{
      if(m.role==='assistant'&&m.tool_calls)return {role:'assistant',content:[...(m.content?[{type:'text',text:m.content}]:[]),...m.tool_calls.map(c=>({type:'tool_use',id:c.id,name:c.function.name,input:JSON.parse(c.function.arguments)}))]};
      if(m.role==='tool')return {role:'user',content:[{type:'tool_result',tool_use_id:m.tool_call_id,content:m.content}]};
      return {role:m.role==='assistant'?'assistant':'user',content:m.content};
    });
    const response=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:requestSignal(signal,this.timeoutMs),headers:{'content-type':'application/json','x-api-key':this.apiKey,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:this.model,system,messages:apiMessages,temperature:this.temperature??temperature,max_tokens:Math.min(this.maxTokens??8192,max_tokens),tools:tools.map(t=>({name:t.name,description:t.description,input_schema:t.parameters}))})});
    if(!response.ok)throw new Error(`Anthropic provider returned HTTP ${response.status}`);
    const data=await response.json(),usage={input_tokens:data.usage?.input_tokens||0,output_tokens:data.usage?.output_tokens||0};try{this.onUsage?.(usage);}catch{}
    return normalized({text:(data.content||[]).filter(x=>x.type==='text').map(x=>x.text).join(''),toolCalls:(data.content||[]).filter(x=>x.type==='tool_use').map(x=>({id:x.id,name:x.name,arguments:x.input})),usage:{...usage,...(data.usage?.cache_read_input_tokens!==undefined?{cached_tokens:data.usage.cache_read_input_tokens}:{})},metadata:{stop_sequence:data.stop_sequence,model:data.model},finish_reason:data.stop_reason,provider_id:this.profileId||'anthropic',model_id:this.model,latency_ms:Date.now()-started,request_id:data.id,stream_complete:true});
  }
}

export function providerFromEnv() {
  if(process.env.ORCHESTRA_PROVIDER==='openai-compatible' && process.env.ORCHESTRA_BASE_URL && process.env.ORCHESTRA_MODEL) return new OpenAICompatProvider({baseUrl:process.env.ORCHESTRA_BASE_URL,model:process.env.ORCHESTRA_MODEL,apiKey:process.env.ORCHESTRA_API_KEY});
  if(process.env.ORCHESTRA_PROVIDER==='anthropic' && process.env.ANTHROPIC_API_KEY) return new AnthropicProvider({apiKey:process.env.ANTHROPIC_API_KEY,model:process.env.ORCHESTRA_MODEL||undefined});
  return new MockProvider();
}

export class ProviderManager {
  constructor({ db, secretStore }) { this.db=db;this.secretStore=secretStore; }
  async getForProfile(profile) {
    const apiKey=profile.key_ref?await this.secretStore.readSecret(profile.key_ref):undefined,timeoutMs=profile.timeout_ms||30000,maxTokens=profile.max_tokens||8192,temperature=profile.temperature??.2,onUsage=usage=>this.db.prepare('UPDATE providers SET input_tokens=input_tokens+?,output_tokens=output_tokens+? WHERE id=?').run(usage.input_tokens||0,usage.output_tokens||0,profile.id);
    let client;if(profile.type==='anthropic')client=new AnthropicProvider({apiKey,model:profile.model,timeoutMs,maxTokens,temperature,onUsage});
    else{const baseUrl=await validateProviderEndpoint(profile.base_url);client=profile.type==='ollama'?new OllamaProvider({baseUrl,model:profile.model,timeoutMs,maxTokens,temperature,keepAlive:profile.keep_alive||'5m',onUsage}):new OpenAICompatProvider({baseUrl,model:profile.model,apiKey,timeoutMs,maxTokens,temperature,onUsage});}
    client.profileId=profile.id;client.profileName=profile.name;client.profileType=profile.type;return client;
  }
  async getDefault() {
    const id=this.db.prepare("SELECT value FROM settings WHERE key='default_provider'").get()?.value;
    const profile=id?this.db.prepare('SELECT * FROM providers WHERE id=? AND enabled=1').get(JSON.parse(id)):null;
    if(profile)return this.getForProfile(profile);
    if(process.env.ORCHESTRA_PROVIDER==='openai-compatible'&&process.env.ORCHESTRA_BASE_URL&&process.env.ORCHESTRA_MODEL)return new OpenAICompatProvider({baseUrl:await validateProviderEndpoint(process.env.ORCHESTRA_BASE_URL),model:process.env.ORCHESTRA_MODEL,apiKey:process.env.ORCHESTRA_API_KEY});
    return providerFromEnv();
  }
}

export async function verifyProviderCapabilities(provider){
 const results={};const attempt=async(name,fn)=>{try{const value=await fn();results[name]={passed:true,...(value||{})};}catch(error){results[name]={passed:false,error:error?.name==='AbortError'?'request cancelled':String(error?.message||'provider request failed').slice(0,180)};}};
 await attempt('basic_text',async()=>{const reply=await provider.chat({messages:[{role:'user',content:'Reply with exactly ORCA.'}],tools:[],max_tokens:32});if(!reply.text.trim())throw new Error('No response text');return {provider_id:reply.provider_id,model_id:reply.model_id,usage:reply.usage};});
 await attempt('structured_json',async()=>{const reply=await provider.chat({messages:[{role:'user',content:'Return a JSON object with status set to ok.'}],tools:[],json:true,max_tokens:64});const parsed=JSON.parse(reply.text);if(!parsed||typeof parsed!=='object')throw new Error('Response was not a JSON object');return {usage:reply.usage};});
 let call=null;await attempt('tool_call',async()=>{const reply=await provider.chat({messages:[{role:'user',content:'Call orca_capability_probe with value set to orca. Do not execute any other action.'}],tools:[{name:'orca_capability_probe',description:'Non-destructive verification function. This function is never executed.',parameters:{type:'object',properties:{value:{type:'string'}},required:['value'],additionalProperties:false}}],max_tokens:96});call=reply.toolCalls?.find(x=>x.name==='orca_capability_probe')||null;if(!call)throw new Error('Model did not return the probe tool call');if(typeof call.arguments?.value!=='string')throw new Error('Tool arguments did not match the probe schema');return {usage:reply.usage};});
 if(call)await attempt('tool_result_roundtrip',async()=>{const assistant={role:'assistant',content:'',tool_calls:[{id:call.id,name:call.name,function:{name:call.name,arguments:JSON.stringify(call.arguments)}}]},tool={role:'tool',tool_call_id:call.id,name:call.name,content:JSON.stringify({probe:'acknowledged'})};const reply=await provider.chat({messages:[{role:'user',content:'Call orca_capability_probe with value set to orca.'},assistant,tool],tools:[],max_tokens:64});if(!reply.text.trim())throw new Error('No response after tool result');return {usage:reply.usage};});else results.tool_result_roundtrip={passed:false,skipped:true,reason:'tool-call probe did not pass'};
 await attempt('streaming',async()=>{let chunks='';const reply=await provider.chat({messages:[{role:'user',content:'Reply with exactly ORCA STREAM.'}],tools:[],max_tokens:32,onChunk:chunk=>{chunks+=chunk;}});if(!reply.stream_complete||!chunks)throw new Error('Stream did not complete with content');return {usage:reply.usage};});
 await attempt('cancellation',async()=>{const controller=new AbortController();controller.abort();try{await provider.chat({messages:[{role:'user',content:'ORCA cancellation probe'}],tools:[],signal:controller.signal,max_tokens:32});throw new Error('Provider ignored an already-aborted signal');}catch(error){if(error?.name!=='AbortError'&&!/cancel/i.test(error?.message||''))throw error;}return {passed:true,client_signal_honored:true};});
 results.long_context={passed:false,skipped:true,reason:'not attempted; context tests require provider-specific safe limits'};
 results.usage_reporting={passed:Boolean(results.basic_text?.usage&&('input_tokens'in results.basic_text.usage)&&('output_tokens'in results.basic_text.usage)),...(results.basic_text?.usage?{usage:results.basic_text.usage}:{})};
 results.error_handling={passed:false,skipped:true,reason:'not probed; no failing request was intentionally sent'};
 return {results,verified_agentic:results.tool_call?.passed===true&&results.tool_result_roundtrip?.passed===true,verified_at:new Date().toISOString()};
}
