/**
 * Typed client for Designer's Data API (/api/v1). Types come from spec/openapi.json.
 *
 * Credentials:
 * - In the browser, inside Designer: nothing to pass. Designer hands the app a short-lived token
 *   for the logged-in user (host.ts), carrying the permissions an admin approved for the app.
 * - A backend (server-side) app: Designer injects DESIGNER_APP_TOKEN into its environment on
 *   install. The client reads it; never hard-code a token or commit one.
 */
import type { components, paths } from './types';
type Schemas = components['schemas'];
export type Caller = Schemas['Caller'];
export type SalesOrder = Schemas['SalesOrder'];
export type SalesOrderDetail = Schemas['SalesOrderDetail'];
export type Estimate = Schemas['Estimate'];
export type EstimateDetail = Schemas['EstimateDetail'];
export type TransactionLine = Schemas['TransactionLine'];
export type DesignProject = Schemas['DesignProject'];
export type DesignProjectDetail = Schemas['DesignProjectDetail'];
export type DesignItem = Schemas['DesignItem'];
export type DesignRevision = Schemas['DesignRevision'];
export type OrderDesignItem = Schemas['OrderDesignItem'];
export type ThroughputDay = Schemas['ThroughputDay'];
export type BlanksOrder = Schemas['BlanksOrder'];
export type Page = Schemas['Page'];
export type StateEntry = Schemas['StateEntry'];
export type ProductionInputs = Schemas['ProductionInputs'];
export type Item = Schemas['Item'];
export interface StateValue<T = unknown> {
    value: T;
    updatedAt: string;
    updatedBy: string;
}
type Query<P extends keyof paths> = paths[P]['get'] extends {
    parameters: {
        query?: infer Q;
    };
} ? NonNullable<Q> : never;
export type SalesOrderQuery = Query<'/salesorders'>;
export type EstimateQuery = Query<'/estimates'>;
export type DesignProjectQuery = Query<'/designprojects'>;
export type ItemQuery = Query<'/items'>;
/** Where an item answer came from: `netsuite` (current) or `cache` (faster, can be behind). */
export type ItemSource = 'netsuite' | 'cache';
export interface PageOf<T> {
    data: T[];
    page: Page;
}
export interface ItemPage extends PageOf<Item> {
    source: ItemSource;
}
/** An error answer from the API: `status` is the HTTP status, `code` the API's error code. */
export declare class DesignerApiError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, code: string, message: string);
}
export interface ClientOptions {
    /** Default: `/api/v1` in the browser; `${DESIGNER_URL}/api/v1` on a server. */
    baseUrl?: string;
    /** App credential (tha_…). Default: DESIGNER_APP_TOKEN on a server, none in the browser. */
    token?: string;
    fetch?: typeof fetch;
}
export declare function createClient(options?: ClientOptions): {
    /** Who the API sees: an app (token) or a user (in Designer), and its scopes. */
    me: () => Promise<{
        kind: "app" | "user";
        name: string;
        scopes: string[];
        ratePerMin: number;
    }>;
    state: {
        keys: () => Promise<{
            key: string;
            bytes: number;
            updatedAt: string;
            updatedBy: string;
        }[]>;
        /** the value, or null if the key was never set */
        get: <T = unknown>(key: string) => Promise<StateValue<T> | null>;
        /**
         * Store a value. Pass `ifUpdatedAt` (the version you read; null = the key must be new) when
         * several people edit the same key: a stale write then fails with a 409 CONFLICT instead of
         * overwriting someone else's change. Returns the new version.
         */
        put: (key: string, value: unknown, ifUpdatedAt?: string | null) => Promise<string>;
        /**
         * Read, change and store a value, retrying when someone else changed it meanwhile.
         * `change` gets the current value (undefined if none) and returns the new one.
         */
        update: <T>(key: string, change: (current: T | undefined) => T, tries?: number) => Promise<T>;
        delete: (key: string) => Promise<boolean>;
    };
    notify: (list: string, subject: string, text: string) => Promise<number>;
    salesorders: {
        list: (q?: SalesOrderQuery) => Promise<PageOf<{
            internalid: number;
            tranid: string | null;
            trandate: string | null;
            customer: number | null;
            customertext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            shipdate: string | null;
            jobname: string | null;
            memo: string | null;
            ponumber: string | null;
            decorationnotes: string | null;
            subtotal: number | null;
            discounttotal: number | null;
            shippingcost: number | null;
            taxtotal: number | null;
            total: number | null;
            discountitem: number | null;
            discountrate: string | null;
            istaxable: boolean;
            subsidiary: number | null;
            location: number | null;
            department: number | null;
            partner: number | null;
            terms: number | null;
            shipmethod: number | null;
            leadsource: number | null;
            subleadsource: number | null;
            interest: number | null;
            billaddressee: string | null;
            billaddr1: string | null;
            billaddr2: string | null;
            billcity: string | null;
            billstate: string | null;
            billzip: string | null;
            billcountry: string | null;
            shipaddressee: string | null;
            shipaddr1: string | null;
            shipaddr2: string | null;
            shipcity: string | null;
            shipstate: string | null;
            shipzip: string | null;
            shipcountry: string | null;
            shipphone: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
            status: string | null;
            statustext: string | null;
            estimate: number | null;
            stage: number | null;
            stagetext: string | null;
            productiontype: number | null;
            productiontypetext: string | null;
            decoration: string | null;
            mustshipdate: string | null;
            inhandsdate: string | null;
            enddate: string | null;
            urgent: boolean | null;
            priority: number | null;
            press: string | null;
            shipmethodtext: string | null;
            quantity: number | null;
            quantitybackordered: number | null;
            quantitycommitted: number | null;
        }>>;
        get: (internalid: number) => Promise<{
            internalid: number;
            tranid: string | null;
            trandate: string | null;
            customer: number | null;
            customertext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            shipdate: string | null;
            jobname: string | null;
            memo: string | null;
            ponumber: string | null;
            decorationnotes: string | null;
            subtotal: number | null;
            discounttotal: number | null;
            shippingcost: number | null;
            taxtotal: number | null;
            total: number | null;
            discountitem: number | null;
            discountrate: string | null;
            istaxable: boolean;
            subsidiary: number | null;
            location: number | null;
            department: number | null;
            partner: number | null;
            terms: number | null;
            shipmethod: number | null;
            leadsource: number | null;
            subleadsource: number | null;
            interest: number | null;
            billaddressee: string | null;
            billaddr1: string | null;
            billaddr2: string | null;
            billcity: string | null;
            billstate: string | null;
            billzip: string | null;
            billcountry: string | null;
            shipaddressee: string | null;
            shipaddr1: string | null;
            shipaddr2: string | null;
            shipcity: string | null;
            shipstate: string | null;
            shipzip: string | null;
            shipcountry: string | null;
            shipphone: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
            status: string | null;
            statustext: string | null;
            estimate: number | null;
            stage: number | null;
            stagetext: string | null;
            productiontype: number | null;
            productiontypetext: string | null;
            decoration: string | null;
            mustshipdate: string | null;
            inhandsdate: string | null;
            enddate: string | null;
            urgent: boolean | null;
            priority: number | null;
            press: string | null;
            shipmethodtext: string | null;
            quantity: number | null;
            quantitybackordered: number | null;
            quantitycommitted: number | null;
        } & {
            items: components["schemas"]["TransactionLine"][];
        }>;
        items: (internalid: number) => Promise<{
            line: number | null;
            item: number | null;
            itemid: string | null;
            itemtype: string | null;
            quantity: number | null;
            quantitycommitted: number | null;
            quantitybackordered: number | null;
            quantityfulfilled: number | null;
            quantitybilled: number | null;
            rate: number | null;
            amount: number | null;
            isclosed: boolean;
            routing: number | null;
            routingtext: string | null;
            routingstep: number | null;
            routingsteptext: string | null;
            workcenter: number | null;
            workcentertext: string | null;
            stepderived: boolean;
            personalization: string | null;
            options: string | null;
        }[]>;
        all: (q?: SalesOrderQuery) => AsyncGenerator<{
            internalid: number;
            tranid: string | null;
            trandate: string | null;
            customer: number | null;
            customertext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            shipdate: string | null;
            jobname: string | null;
            memo: string | null;
            ponumber: string | null;
            decorationnotes: string | null;
            subtotal: number | null;
            discounttotal: number | null;
            shippingcost: number | null;
            taxtotal: number | null;
            total: number | null;
            discountitem: number | null;
            discountrate: string | null;
            istaxable: boolean;
            subsidiary: number | null;
            location: number | null;
            department: number | null;
            partner: number | null;
            terms: number | null;
            shipmethod: number | null;
            leadsource: number | null;
            subleadsource: number | null;
            interest: number | null;
            billaddressee: string | null;
            billaddr1: string | null;
            billaddr2: string | null;
            billcity: string | null;
            billstate: string | null;
            billzip: string | null;
            billcountry: string | null;
            shipaddressee: string | null;
            shipaddr1: string | null;
            shipaddr2: string | null;
            shipcity: string | null;
            shipstate: string | null;
            shipzip: string | null;
            shipcountry: string | null;
            shipphone: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
            status: string | null;
            statustext: string | null;
            estimate: number | null;
            stage: number | null;
            stagetext: string | null;
            productiontype: number | null;
            productiontypetext: string | null;
            decoration: string | null;
            mustshipdate: string | null;
            inhandsdate: string | null;
            enddate: string | null;
            urgent: boolean | null;
            priority: number | null;
            press: string | null;
            shipmethodtext: string | null;
            quantity: number | null;
            quantitybackordered: number | null;
            quantitycommitted: number | null;
        }, any, any>;
    };
    estimates: {
        list: (q?: EstimateQuery) => Promise<PageOf<{
            internalid: number;
            tranid: string | null;
            trandate: string | null;
            customer: number | null;
            customertext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            shipdate: string | null;
            jobname: string | null;
            memo: string | null;
            ponumber: string | null;
            decorationnotes: string | null;
            subtotal: number | null;
            discounttotal: number | null;
            shippingcost: number | null;
            taxtotal: number | null;
            total: number | null;
            discountitem: number | null;
            discountrate: string | null;
            istaxable: boolean;
            subsidiary: number | null;
            location: number | null;
            department: number | null;
            partner: number | null;
            terms: number | null;
            shipmethod: number | null;
            leadsource: number | null;
            subleadsource: number | null;
            interest: number | null;
            billaddressee: string | null;
            billaddr1: string | null;
            billaddr2: string | null;
            billcity: string | null;
            billstate: string | null;
            billzip: string | null;
            billcountry: string | null;
            shipaddressee: string | null;
            shipaddr1: string | null;
            shipaddr2: string | null;
            shipcity: string | null;
            shipstate: string | null;
            shipzip: string | null;
            shipcountry: string | null;
            shipphone: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
            status: string | null;
            statustext: string | null;
            expirationdate: string | null;
        }>>;
        get: (internalid: number) => Promise<{
            internalid: number;
            tranid: string | null;
            trandate: string | null;
            customer: number | null;
            customertext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            shipdate: string | null;
            jobname: string | null;
            memo: string | null;
            ponumber: string | null;
            decorationnotes: string | null;
            subtotal: number | null;
            discounttotal: number | null;
            shippingcost: number | null;
            taxtotal: number | null;
            total: number | null;
            discountitem: number | null;
            discountrate: string | null;
            istaxable: boolean;
            subsidiary: number | null;
            location: number | null;
            department: number | null;
            partner: number | null;
            terms: number | null;
            shipmethod: number | null;
            leadsource: number | null;
            subleadsource: number | null;
            interest: number | null;
            billaddressee: string | null;
            billaddr1: string | null;
            billaddr2: string | null;
            billcity: string | null;
            billstate: string | null;
            billzip: string | null;
            billcountry: string | null;
            shipaddressee: string | null;
            shipaddr1: string | null;
            shipaddr2: string | null;
            shipcity: string | null;
            shipstate: string | null;
            shipzip: string | null;
            shipcountry: string | null;
            shipphone: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
            status: string | null;
            statustext: string | null;
            expirationdate: string | null;
        } & {
            items: components["schemas"]["TransactionLine"][];
        }>;
        items: (internalid: number) => Promise<{
            line: number | null;
            item: number | null;
            itemid: string | null;
            itemtype: string | null;
            quantity: number | null;
            quantitycommitted: number | null;
            quantitybackordered: number | null;
            quantityfulfilled: number | null;
            quantitybilled: number | null;
            rate: number | null;
            amount: number | null;
            isclosed: boolean;
            routing: number | null;
            routingtext: string | null;
            routingstep: number | null;
            routingsteptext: string | null;
            workcenter: number | null;
            workcentertext: string | null;
            stepderived: boolean;
            personalization: string | null;
            options: string | null;
        }[]>;
        all: (q?: EstimateQuery) => AsyncGenerator<{
            internalid: number;
            tranid: string | null;
            trandate: string | null;
            customer: number | null;
            customertext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            shipdate: string | null;
            jobname: string | null;
            memo: string | null;
            ponumber: string | null;
            decorationnotes: string | null;
            subtotal: number | null;
            discounttotal: number | null;
            shippingcost: number | null;
            taxtotal: number | null;
            total: number | null;
            discountitem: number | null;
            discountrate: string | null;
            istaxable: boolean;
            subsidiary: number | null;
            location: number | null;
            department: number | null;
            partner: number | null;
            terms: number | null;
            shipmethod: number | null;
            leadsource: number | null;
            subleadsource: number | null;
            interest: number | null;
            billaddressee: string | null;
            billaddr1: string | null;
            billaddr2: string | null;
            billcity: string | null;
            billstate: string | null;
            billzip: string | null;
            billcountry: string | null;
            shipaddressee: string | null;
            shipaddr1: string | null;
            shipaddr2: string | null;
            shipcity: string | null;
            shipstate: string | null;
            shipzip: string | null;
            shipcountry: string | null;
            shipphone: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
            status: string | null;
            statustext: string | null;
            expirationdate: string | null;
        }, any, any>;
    };
    designprojects: {
        list: (q?: DesignProjectQuery) => Promise<PageOf<{
            internalid: number;
            name: string | null;
            altname: string | null;
            customer: number | null;
            customertext: string | null;
            estimate: number | null;
            salesorder: number | null;
            status: number | null;
            statustext: string;
            itemstatus: number | null;
            itemstatustext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            salesrepemail: string | null;
            designer: number | null;
            designertext: string | null;
            arttype: number | null;
            rushfee: number | null;
            duedate: string | null;
            orderduedate: string | null;
            completeddate: string | null;
            designstarted: string | null;
            designcompleted: string | null;
            sent: string | null;
            memo: string | null;
            spec: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
        }>>;
        get: (internalid: number) => Promise<{
            internalid: number;
            name: string | null;
            altname: string | null;
            customer: number | null;
            customertext: string | null;
            estimate: number | null;
            salesorder: number | null;
            status: number | null;
            statustext: string;
            itemstatus: number | null;
            itemstatustext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            salesrepemail: string | null;
            designer: number | null;
            designertext: string | null;
            arttype: number | null;
            rushfee: number | null;
            duedate: string | null;
            orderduedate: string | null;
            completeddate: string | null;
            designstarted: string | null;
            designcompleted: string | null;
            sent: string | null;
            memo: string | null;
            spec: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
        } & {
            items: components["schemas"]["DesignItem"][];
        }>;
        items: (internalid: number) => Promise<{
            internalid: number;
            name: string | null;
            altname: string | null;
            designproject: number | null;
            line: number | null;
            item: number | null;
            garment: number | null;
            placement: string | null;
            decorationtype: string | null;
            routing: number | null;
            inkcolors: string | null;
            colors: string | null;
            fonts: string | null;
            garmentsizes: string | null;
            garmentcolors: string | null;
            quantity: number | null;
            price: number | null;
            status: number | null;
            statustext: string | null;
            stage: number | null;
            designer: number | null;
            revision: number | null;
            submitted: string | null;
            viewed: string | null;
            approved: string | null;
            memo: string | null;
        }[]>;
        revisions: (internalid: number, itemid: number) => Promise<{
            internalid: number;
            name: string | null;
            designproject: number | null;
            designitem: number | null;
            revision: number | null;
            status: number | null;
            statustext: string | null;
            designer: number | null;
            submitter: number | null;
            reviewer: number | null;
            designed: string | null;
            submitted: string | null;
            viewed: string | null;
            reviewed: string | null;
            inkcolors: string | null;
            dimensions: string | null;
            memo: string | null;
            review: string | null;
        }[]>;
        all: (q?: DesignProjectQuery) => AsyncGenerator<{
            internalid: number;
            name: string | null;
            altname: string | null;
            customer: number | null;
            customertext: string | null;
            estimate: number | null;
            salesorder: number | null;
            status: number | null;
            statustext: string;
            itemstatus: number | null;
            itemstatustext: string | null;
            salesrep: number | null;
            salesreptext: string | null;
            salesrepemail: string | null;
            designer: number | null;
            designertext: string | null;
            arttype: number | null;
            rushfee: number | null;
            duedate: string | null;
            orderduedate: string | null;
            completeddate: string | null;
            designstarted: string | null;
            designcompleted: string | null;
            sent: string | null;
            memo: string | null;
            spec: string | null;
            frontconversation: string | null;
            created: string | null;
            modified: string | null;
        }, any, any>;
    };
    designitems: (salesorders: number[]) => Promise<OrderDesignItem[]>;
    items: {
        list: (q: ItemQuery) => Promise<ItemPage>;
        get: (internalid: number, source?: ItemSource) => Promise<{
            internalid: number;
            itemid: string | null;
            displayname: string | null;
            description: string | null;
            type: string | null;
            matrix: "parent" | "child" | null;
            parent: number | null;
            upc: string | null;
            size: string | null;
            color: string | null;
            pickbin: string | null;
            overstockbin: string | null;
            subsidiaries: number[];
            averagecost: number | null;
            inactive: boolean;
            modified: string | null;
            synced: string | null;
        }>;
        all: (q: ItemQuery) => AsyncGenerator<{
            internalid: number;
            itemid: string | null;
            displayname: string | null;
            description: string | null;
            type: string | null;
            matrix: "parent" | "child" | null;
            parent: number | null;
            upc: string | null;
            size: string | null;
            color: string | null;
            pickbin: string | null;
            overstockbin: string | null;
            subsidiaries: number[];
            averagecost: number | null;
            inactive: boolean;
            modified: string | null;
            synced: string | null;
        }, any, any>;
        /** Exactly these items, active or not, in id order (200 a request). Missing ids are simply absent. */
        byIds: (ids: number[], source?: ItemSource) => Promise<{
            internalid: number;
            itemid: string | null;
            displayname: string | null;
            description: string | null;
            type: string | null;
            matrix: "parent" | "child" | null;
            parent: number | null;
            upc: string | null;
            size: string | null;
            color: string | null;
            pickbin: string | null;
            overstockbin: string | null;
            subsidiaries: number[];
            averagecost: number | null;
            inactive: boolean;
            modified: string | null;
            synced: string | null;
        }[]>;
        /** Active items with these UPCs (100 a request). Two items sharing a UPC both come back. */
        byUpc: (upcs: string[], source?: ItemSource) => Promise<{
            internalid: number;
            itemid: string | null;
            displayname: string | null;
            description: string | null;
            type: string | null;
            matrix: "parent" | "child" | null;
            parent: number | null;
            upc: string | null;
            size: string | null;
            color: string | null;
            pickbin: string | null;
            overstockbin: string | null;
            subsidiaries: number[];
            averagecost: number | null;
            inactive: boolean;
            modified: string | null;
            synced: string | null;
        }[]>;
    };
    production: {
        /** Invoiced pieces and dollars per day and production type, since `from` (≤ 180 days back). */
        throughput: (from: string) => Promise<{
            date: string;
            productiontype: number | null;
            productiontypetext: string | null;
            invoices: number;
            pieces: number;
            amount: number;
        }[]>;
        /** Open sales orders waiting on blanks, and whether those items are on an open purchase order. */
        blanks: () => Promise<{
            salesorder: number;
            backorderedlines: number;
            onpo: number;
            expected: string | null;
            ponumber: string | null;
        }[]>;
        /**
         * Everything a planning board needs about open orders in one read (refreshed every minute):
         * orders with stage and dates, design items, ink specs, artwork inks/stitches, blanks, throughput.
         * Proof links in it are signed for this app and expire in 60 minutes.
         */
        inputs: () => Promise<{
            asof: string;
            refreshedat: string | null;
            refresherror: string | null;
            historystart: string | null;
            orders: {
                internalid: number;
                tranid: string | null;
                trandate: string | null;
                status: string | null;
                customer: number | null;
                customertext: string | null;
                ponumber: string | null;
                stage: number | null;
                productiontype: number | null;
                decoration: string | null;
                mustshipdate: string | null;
                inhandsdate: string | null;
                enddate: string | null;
                urgent: boolean;
                priority: number | null;
                press: number | null;
                shipmethodtext: string | null;
                shipstate: string | null;
                quantity: number | null;
                quantitybackordered: number | null;
                total: number | null;
                stagechangedat: string | null;
                proofurl: string | null;
            }[];
            items: {
                salesorder: number;
                colors: string | null;
                inks: string | null;
                placement: string | null;
                designproject: number | null;
                proofrevision: number | null;
                revision: number | null;
                decorationtype: number | null;
                proofurl: string | null;
            }[];
            inkspecs: {
                revision: number;
                inkcolor: number;
                name: string;
                code: string | null;
                hex: string | null;
            }[];
            artwork: {
                salesorder: number;
                inks: string[];
                screens: number | null;
                stitches: number | null;
                colorchanges: number | null;
            }[];
            blanks: {
                salesorder: number;
                quantitybackordered: number | null;
                quantityonpurchaseorder: number | null;
                expecteddate: string | null;
                purchaseorder: string | null;
            }[];
            throughput: {
                date: string;
                productiontype: number | null;
                quantity: number | null;
                amount: number | null;
            }[];
        }>;
    };
};
export type DesignerClient = ReturnType<typeof createClient>;
export {};
