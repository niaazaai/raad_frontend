import {ResponsiveImage} from './responsive-image';


import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from './raad-link';
import {useScopedState} from './use-scoped-state';
import {usePathname,useRouter} from '@/marketing/shims/next-navigation';
import {ArrowRight,ArrowUpRight,Search,X,Send,RotateCcw} from 'lucide-react';
import {Dialog,DialogTrigger,DialogContent,DialogTitle,DialogDescription} from '@/marketing/ui/dialog';
import {Command,CommandInput,CommandList,CommandItem,CommandEmpty,CommandGroup} from '@/marketing/ui/command';
import {Popover,PopoverTrigger,PopoverContent} from '@/marketing/ui/popover';
import type {HelpReply} from './content/search';
import {useSearchEngine} from './use-search-engine';
import {homepageBrandText} from './homepage-copy';

export function SiteSearch(){
  const path=usePathname(),router=useRouter();
  const [open,setOpen]=useScopedState(path,false),[query,setQuery]=useState('');
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setOpen(v=>!v)}};
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  },[setOpen]);
  const {engine,failed}=useSearchEngine(open);
  const results=!engine?[]:query.trim()?engine.searchSite(query,24):['/qualifications','/success-stories','/about/faculty','/contact'].map(p=>engine.searchIndex.find(e=>e.path===p)!);
  function navigate(path:string){setOpen(false);if(!window.crypto?.subtle)window.location.assign(path);else router.push(path)}
  return <Dialog open={open} onOpenChange={v=>{setOpen(v);if(v)setQuery('')}}><DialogTrigger asChild><button className="site-search-trigger" aria-label="Search the whole Raad website" title="Search Raad (Ctrl or ⌘ K)"><Search size={21}/></button></DialogTrigger><DialogContent className="site-search-dialog"><DialogTitle>What would you like to explore?</DialogTitle><DialogDescription>Search qualifications, courses, people, student achievements and more.</DialogDescription><Command shouldFilter={false} className="raad-command"><CommandInput value={query} onValueChange={setQuery} placeholder="Search Raad…" aria-label="Search all website content"/><CommandList><CommandEmpty>{failed?'Search could not load. Browse all pages below or contact our team.':!engine?'Loading website search…':'No matches yet. Try “FIA”, “fees” or a student’s name.'}</CommandEmpty><CommandGroup heading={query.trim()?`${results.length} matching pages`:'A good place to start'}>{results.map(result=><CommandItem key={result.path} value={result.path} onSelect={()=>navigate(result.path)}><span><small>{result.category}</small><strong>{path==='/'||path?.startsWith('/courses')?homepageBrandText(result.title):result.title}</strong></span><ArrowUpRight size={19}/></CommandItem>)}</CommandGroup></CommandList></Command><div className="search-dialog-footer"><span><kbd>↑</kbd><kbd>↓</kbd> to explore · <kbd>Enter</kbd> to open</span><Link href="/sitemap" onClick={()=>setOpen(false)}>Browse all pages<ArrowRight size={15}/></Link></div></DialogContent></Dialog>;
}

type ChatMessage={id:number;role:'user'|'guide';text:string;links?:HelpReply['links'];personSlug?:string};
const greeting:ChatMessage={id:0,role:'guide',text:'Hi, I’m Nexa — your digital assistant at Raad. How can I help you today?',links:[{href:'/help-center',label:'Explore the Help Center'}]};
function NexaRobot(){return <span className="nexa-robot" aria-hidden="true"><svg className="robot-clips" width="0" height="0"><defs><clipPath id="nexa-hand-clip" clipPathUnits="objectBoundingBox"><path d="M .144 .494 L .173 .446 L .223 .432 L .268 .46 L .298 .51 L .289 .574 L .253 .593 L .201 .557 Z"/></clipPath><clipPath id="nexa-body-clip" clipPathUnits="objectBoundingBox"><path clipRule="evenodd" d="M 0 0 H 1 V 1 H 0 Z M .144 .494 L .173 .446 L .223 .432 L .268 .46 L .298 .51 L .289 .574 L .253 .593 L .201 .557 Z"/></clipPath></defs></svg><ResponsiveImage src="/assets/v4/nexa-robot.png" width={626} height={626} alt="" className="nexa-robot-body"/><ResponsiveImage src="/assets/v4/nexa-robot.png" width={626} height={626} alt="" className="nexa-robot-hand"/></span>}
export function Nexa(){
  const path=usePathname();
  const [open,setOpen]=useScopedState(path,false),[question,setQuestion]=useState(''),[messages,setMessages]=useState<ChatMessage[]>([greeting]);
  const input=useRef<HTMLInputElement>(null),log=useRef<HTMLDivElement>(null),sequence=useRef(1);
  const {engine,failed}=useSearchEngine(open);
  useEffect(()=>{if(open&&log.current)log.current.scrollTop=log.current.scrollHeight},[messages,open]);
  function ask(q:string){
    const value=q.trim();if(!value||!engine)return;
    const reply=engine.answerQuestion(value,[...messages].reverse().find(m=>m.personSlug)?.personSlug);
    const userId=sequence.current++,guideId=sequence.current++;
    setMessages(old=>[...old,{id:userId,role:'user',text:value},{id:guideId,role:'guide',...reply}]);setQuestion('');input.current?.focus();
  }
  function submit(e:FormEvent){e.preventDefault();ask(question)}
  return <div className="nexa-widget"><Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button className="nexa-launcher" aria-label={open?'Close Nexa website guide':'Ask Nexa, Raad’s website guide'} title="Ask Nexa"><NexaRobot/><span className="nexa-launcher-label">Ask Nexa</span>{open&&<span className="nexa-close-badge"><X size={13}/></span>}</button></PopoverTrigger><PopoverContent className="nexa-panel" align="end" side="top" sideOffset={14} aria-labelledby="nexa-title" onOpenAutoFocus={e=>{e.preventDefault();input.current?.focus()}}><div className="nexa-heading"><span className="nexa-avatar"><ResponsiveImage src="/assets/v4/nexa-robot.png" alt="" width={48} height={48}/></span><div><h2 id="nexa-title">Nexa</h2><p>Your Raad Digital Assistant</p></div><button aria-label="Start a new conversation" title="Start again" onClick={()=>setMessages([greeting])}><RotateCcw size={17}/></button><button aria-label="Close Nexa" onClick={()=>setOpen(false)}><X size={19}/></button></div>
    <div className="nexa-messages" ref={log} role="log" aria-label="Conversation with Nexa" aria-live="polite" aria-relevant="additions">{messages.map(message=><div key={message.id} className={'nexa-message '+message.role}><span className="sr-only">{message.role==='user'?'You':'Nexa'}: </span><p>{path==='/'&&message.role==='guide'?homepageBrandText(message.text):message.text}</p>{message.links&&<div className="nexa-message-links">{message.links.map(link=><Link href={link.href} key={link.href} onClick={()=>setOpen(false)}>{path==='/'?homepageBrandText(link.label):link.label}<ArrowUpRight size={15}/></Link>)}</div>}</div>)}</div>
    {!engine&&<p role="status" className="nexa-note">{failed?'The guide could not load. Please use the Help Center or contact our team.':'Loading the website guide…'}</p>}
    {engine&&messages.length===1&&<div className="nexa-suggestions">{['Where should I start?','Student success stories','How much are the fees?'].map(q=><button key={q} onClick={()=>ask(q)}>{q}<ArrowRight size={14}/></button>)}</div>}
    <form className="nexa-form" onSubmit={submit}><label htmlFor="nexa-question" className="sr-only">Ask Nexa a question</label><input ref={input} id="nexa-question" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about Raad…" maxLength={500} autoComplete="off"/><button type="submit" disabled={!engine||!question.trim()} aria-label="Ask question"><Send size={18}/></button></form><p className="nexa-note">Website guide · For personal advice, <Link href="/contact" onClick={()=>setOpen(false)}>contact our team</Link>.</p>
    </PopoverContent></Popover></div>;
}
