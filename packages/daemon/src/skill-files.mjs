import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { validateSkill } from './intelligence.mjs';

function parseFrontMatter(text){
 const match=String(text).match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/);if(!match)throw new Error('SKILL.md needs front matter bounded by --- lines.');const fields={};
 for(const line of match[1].split(/\r?\n/)){const item=line.match(/^([a-z_]+):\s*(.*)$/);if(!item)throw new Error(`Invalid SKILL.md metadata line: ${line}`);const [,key,raw]=item;let value=raw.trim();if(value.startsWith('[')){try{value=JSON.parse(value)}catch{throw new Error(`Skill ${key} must use a valid JSON array.`)}}fields[key]=value;}
 return {fields,instructions:match[2].trim()};
}
export async function loadSkillMarkdown(filePath,{source='bundled',trusted=true,capabilities=[],tools=[]}={}){
 const {fields,instructions}=parseFrontMatter(await readFile(filePath,'utf8')),skill={id:fields.id,name:fields.name,description:fields.description,version:fields.version,category:fields.category,tags:fields.tags||[],permissions:fields.permissions||[],required_capabilities:fields.required_capabilities||[],required_tools:fields.required_tools||[],examples:fields.examples||[],input_expectations:fields.input_expectations||[],output_expectations:fields.output_expectations||[],test_cases:fields.test_cases||[],instructions,status:'active',source,trusted};return validateSkill(skill,{capabilities,tools});
}
export async function loadSkillDirectory(directory,options={}){
 let names=[];try{names=await readdir(directory,{withFileTypes:true})}catch(error){if(error.code==='ENOENT')return [];throw error;}const skills=[];
 for(const entry of names.sort((a,b)=>a.name.localeCompare(b.name))){if(entry.isDirectory()){skills.push(...await loadSkillDirectory(join(directory,entry.name),options));continue;}if(entry.isFile()&&entry.name==='SKILL.md')skills.push(await loadSkillMarkdown(join(directory,entry.name),options));}
 return skills;
}
