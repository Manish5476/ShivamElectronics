import type {ReactNode} from 'react';
import {resolvePublicImageUrl} from '../lib/publicImages';
export default function ShowroomPageHero({title,eyebrow,description,image,children}:{title:string;eyebrow?:string;description?:string;image?:string|null;children?:ReactNode}){
 return <section className="showroom-page-hero"><div className="showroom-page-copy">{eyebrow&&<p className="showroom-kicker">{eyebrow}</p>}<h1>{title}</h1>{description&&<p className="showroom-hero-description">{description}</p>}{children&&<div className="flex flex-wrap gap-2 mt-4">{children}</div>}</div>{image&&<div className="showroom-page-art"><img alt={title} src={resolvePublicImageUrl(image)} loading="eager"/></div>}</section>
}
